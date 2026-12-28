-- ============================================================================
-- 029_signatures_qr.sql
-- Phase 1 roadmap — item 1.1 : émargement QR + e-signature.
--
-- Two unrelated-but-adjacent concerns, shipped together:
-- (A) Émargement QR : each session_slot gets a signature_token (opaque UUID)
--     used to build a URL /emargement/:token the trainer displays as a QR.
--     Stagiaires scan it, pick their name, sign on-screen. A public RPC
--     writes to attendances under RLS-equivalent checks (slot date = today,
--     enrollment belongs to the slot's session, trainer-generated token).
--
-- (B) E-signature requests : `signature_requests` is the home for
--     YouSign / DocuSign / future providers — one row per signing attempt,
--     an enum for status, a jsonb for signatories, and the provider +
--     provider_request_id so webhooks can look it up. No provider-specific
--     logic sits in SQL — the edge functions do that. This migration is
--     purely the data model + RLS.
-- ============================================================================

-- (A) Émargement QR --------------------------------------------------------

ALTER TABLE public.session_slots
  ADD COLUMN IF NOT EXISTS signature_token UUID UNIQUE DEFAULT gen_random_uuid();

-- Back-fill tokens for existing rows (no-op on fresh installs).
UPDATE public.session_slots
   SET signature_token = gen_random_uuid()
 WHERE signature_token IS NULL;

CREATE INDEX IF NOT EXISTS idx_session_slots_token ON public.session_slots(signature_token);

-- Public RPC: stagiaire signs via the QR link. Called anon.
-- Strict preconditions, all verified server-side:
--   • the token resolves to an existing slot;
--   • the slot's date is today (no backdating, no advance-signing);
--   • the enrollment belongs to the same session as the slot;
--   • a signature_data blob is provided (data URL from a canvas).
-- Upserts into public.attendances. Returns the attendance id.
CREATE OR REPLACE FUNCTION public.claim_slot_signature(
  token           UUID,
  enrollment      UUID,
  sig_data        TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slot      RECORD;
  v_session   UUID;
  v_org       UUID;
  v_attendance_id UUID;
BEGIN
  IF token IS NULL OR enrollment IS NULL OR sig_data IS NULL OR length(sig_data) < 32 THEN
    RAISE EXCEPTION 'invalid arguments';
  END IF;

  SELECT ss.id, ss.session_id, ss.slot_date, s.organization_id
    INTO v_slot
    FROM public.session_slots ss
    JOIN public.sessions s ON s.id = ss.session_id
   WHERE ss.signature_token = token;

  IF v_slot.id IS NULL THEN
    RAISE EXCEPTION 'invalid signature token';
  END IF;

  IF v_slot.slot_date <> (now() AT TIME ZONE 'UTC')::DATE
     AND v_slot.slot_date <> (now() AT TIME ZONE 'Europe/Paris')::DATE THEN
    RAISE EXCEPTION 'slot is not scheduled for today';
  END IF;

  -- Enrollment must belong to the same session (RLS equivalent at app layer).
  SELECT e.session_id, e.organization_id
    INTO v_session, v_org
    FROM public.enrollments e
   WHERE e.id = enrollment;

  IF v_session IS NULL OR v_session <> v_slot.session_id THEN
    RAISE EXCEPTION 'enrollment does not belong to this slot';
  END IF;
  IF v_org IS NULL OR v_org <> v_slot.organization_id THEN
    RAISE EXCEPTION 'organization mismatch';
  END IF;

  INSERT INTO public.attendances (
    enrollment_id, session_slot_id, organization_id,
    is_present, signed_at, signature_data
  )
  VALUES (enrollment, v_slot.id, v_org, TRUE, now(), sig_data)
  ON CONFLICT (enrollment_id, session_slot_id)
    DO UPDATE SET
      is_present     = TRUE,
      signed_at      = now(),
      signature_data = EXCLUDED.signature_data
  RETURNING id INTO v_attendance_id;

  RETURN v_attendance_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_slot_signature(UUID, UUID, TEXT) TO anon, authenticated;

-- Read-only public RPC to hydrate the sign page: slot info + enrollment list.
-- Returns a jsonb so the client needs one call, not two.
CREATE OR REPLACE FUNCTION public.get_slot_signing_info(token UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_slot    RECORD;
  v_result  JSONB;
BEGIN
  SELECT
    ss.id, ss.slot_date, ss.start_time, ss.end_time, ss.period, ss.topic,
    s.id AS session_id, s.code AS session_code,
    f.title AS formation_title,
    o.name AS organization_name
    INTO v_slot
    FROM public.session_slots ss
    JOIN public.sessions s     ON s.id = ss.session_id
    JOIN public.formations f   ON f.id = s.formation_id
    JOIN public.organizations o ON o.id = s.organization_id
   WHERE ss.signature_token = token;

  IF v_slot.id IS NULL THEN
    RETURN jsonb_build_object('error', 'invalid_token');
  END IF;

  SELECT jsonb_build_object(
    'slot', jsonb_build_object(
      'id',         v_slot.id,
      'slot_date',  v_slot.slot_date,
      'start_time', v_slot.start_time,
      'end_time',   v_slot.end_time,
      'period',     v_slot.period,
      'topic',      v_slot.topic
    ),
    'session', jsonb_build_object(
      'id',   v_slot.session_id,
      'code', v_slot.session_code
    ),
    'formation', jsonb_build_object('title', v_slot.formation_title),
    'organization', jsonb_build_object('name', v_slot.organization_name),
    'enrollments', (
      SELECT COALESCE(jsonb_agg(
        jsonb_build_object(
          'id',         e.id,
          'first_name', b.first_name,
          'last_name',  b.last_name,
          'already_signed', EXISTS (
            SELECT 1 FROM public.attendances a
             WHERE a.session_slot_id = v_slot.id
               AND a.enrollment_id = e.id
               AND a.signed_at IS NOT NULL
          )
        )
        ORDER BY b.last_name, b.first_name
      ), '[]'::jsonb)
      FROM public.enrollments e
      JOIN public.beneficiaries b ON b.id = e.beneficiary_id
      WHERE e.session_id = v_slot.session_id
        AND (e.status IS NULL OR e.status NOT IN ('pre_inscrit','annule'))
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_slot_signing_info(UUID) TO anon, authenticated;

-- (B) E-signature requests -----------------------------------------------

CREATE TYPE public.signature_provider AS ENUM ('yousign', 'docusign', 'internal');

CREATE TYPE public.signature_status AS ENUM (
  'draft',
  'pending',
  'in_progress',
  'signed',
  'declined',
  'expired',
  'error'
);

CREATE TABLE public.signature_requests (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id      UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  document_type        TEXT NOT NULL CHECK (
    document_type IN ('convention', 'devis', 'contrat', 'reglement', 'autre')
  ),
  document_id          UUID,                 -- optional: pointer to the source doc
  document_name        TEXT NOT NULL,
  document_hash        TEXT,                 -- SHA-256 of the exact bytes sent to sign

  provider             public.signature_provider NOT NULL DEFAULT 'yousign',
  provider_request_id  TEXT,                 -- returned by the provider on creation
  status               public.signature_status NOT NULL DEFAULT 'draft',

  signatories          JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Shape expected:
  -- [{ "first_name": "...", "last_name": "...", "email": "...",
  --    "phone": "...", "role": "signer|witness", "signed_at": null, "status": "pending" }]

  signed_pdf_url       TEXT,                 -- storage path to the finalized PDF
  decline_reason       TEXT,
  last_event_at        TIMESTAMPTZ,

  created_by           UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ DEFAULT now(),
  updated_at           TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_sig_req_org_doc ON public.signature_requests(organization_id, document_type, document_id);
CREATE INDEX idx_sig_req_provider ON public.signature_requests(provider, provider_request_id);
CREATE INDEX idx_sig_req_status ON public.signature_requests(organization_id, status);

ALTER TABLE public.signature_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sig_req_staff_all"
  ON public.signature_requests FOR ALL
  USING  (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (organization_id = public.organization_id() AND public.is_staff());

COMMENT ON TABLE public.signature_requests IS
  'E-signature requests via an external provider (YouSign, DocuSign). The actual provider calls happen in edge functions; this table is the home for the request lifecycle.';
