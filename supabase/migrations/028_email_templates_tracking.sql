-- ============================================================================
-- 028_email_templates_tracking.sql
-- Phase 1 roadmap — item 1.2 : templates emails + variables + tracking.
--
-- 1. public.email_templates : bibliothèque de templates par type de document
--    (devis, convention, facture, certificat, convocation). Un template "par
--    défaut" par doc_type sert de pré-remplissage à SendDocumentEmailDialog.
-- 2. Ajout de colonnes de tracking sur public.document_emails :
--    tracking_id (UUID public opaque), open_count, first_opened_at,
--    last_opened_at, click_count.
-- 3. public.email_events : log fin-grained (opens, clicks, bounces),
--    chainé aux document_emails par FK.
-- 4. RPCs publiques (anon + authenticated) : public.track_email_open
--    et public.track_email_click, appelées par la edge function
--    email-track qui sert le pixel 1x1 et redirige les clics.
-- ============================================================================

CREATE TYPE public.email_event_type AS ENUM (
  'open',
  'click',
  'bounce',
  'complaint'
);

-- Templates --------------------------------------------------------------

CREATE TABLE public.email_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  document_type   TEXT NOT NULL CHECK (
    document_type IN ('devis', 'convention', 'facture', 'certificat', 'convocation', 'emargement')
  ),
  name            TEXT NOT NULL,
  subject         TEXT NOT NULL,
  body            TEXT NOT NULL,
  is_default      BOOLEAN NOT NULL DEFAULT FALSE,
  variables_used  TEXT[] DEFAULT '{}',

  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),

  UNIQUE (organization_id, document_type, name)
);

CREATE INDEX idx_email_templates_org_type ON public.email_templates(organization_id, document_type);

-- At most one default per (org, doc_type)
CREATE UNIQUE INDEX uq_email_templates_default
  ON public.email_templates(organization_id, document_type)
  WHERE is_default = TRUE;

-- Tracking columns on document_emails -----------------------------------

ALTER TABLE public.document_emails
  ADD COLUMN IF NOT EXISTS tracking_id       UUID UNIQUE DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS open_count        INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS first_opened_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_opened_at    TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS click_count       INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS template_id       UUID REFERENCES public.email_templates(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_document_emails_tracking ON public.document_emails(tracking_id);

-- Events table -----------------------------------------------------------

CREATE TABLE public.email_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id        UUID NOT NULL REFERENCES public.document_emails(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_type      public.email_event_type NOT NULL,
  url             TEXT,
  ip              INET,
  user_agent      TEXT,
  occurred_at     TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_email_events_email ON public.email_events(email_id, occurred_at DESC);
CREATE INDEX idx_email_events_org   ON public.email_events(organization_id, occurred_at DESC);

-- RPCs (public: called by the edge function on behalf of anon readers) --

CREATE OR REPLACE FUNCTION public.track_email_open(
  tracking UUID,
  ua       TEXT DEFAULT NULL,
  client_ip INET DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email RECORD;
BEGIN
  SELECT id, organization_id
    INTO v_email
    FROM public.document_emails
   WHERE tracking_id = tracking;

  IF v_email.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.document_emails
     SET open_count      = open_count + 1,
         first_opened_at = COALESCE(first_opened_at, now()),
         last_opened_at  = now()
   WHERE id = v_email.id;

  INSERT INTO public.email_events (email_id, organization_id, event_type, url, ip, user_agent)
  VALUES (v_email.id, v_email.organization_id, 'open', NULL, client_ip, ua);
END;
$$;

CREATE OR REPLACE FUNCTION public.track_email_click(
  tracking   UUID,
  clicked_url TEXT,
  ua          TEXT DEFAULT NULL,
  client_ip   INET DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email RECORD;
BEGIN
  SELECT id, organization_id
    INTO v_email
    FROM public.document_emails
   WHERE tracking_id = tracking;

  IF v_email.id IS NULL THEN
    RETURN;
  END IF;

  UPDATE public.document_emails
     SET click_count = click_count + 1
   WHERE id = v_email.id;

  INSERT INTO public.email_events (email_id, organization_id, event_type, url, ip, user_agent)
  VALUES (v_email.id, v_email.organization_id, 'click', clicked_url, client_ip, ua);
END;
$$;

GRANT EXECUTE ON FUNCTION public.track_email_open(UUID, TEXT, INET)  TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.track_email_click(UUID, TEXT, TEXT, INET) TO anon, authenticated;

-- RLS --------------------------------------------------------------------

ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_events    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "email_templates_staff_all"
  ON public.email_templates FOR ALL
  USING  (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (organization_id = public.organization_id() AND public.is_staff());

CREATE POLICY "email_events_staff_select"
  ON public.email_events FOR SELECT
  USING (organization_id = public.organization_id() AND public.is_staff());

-- Events are only written by the SECURITY DEFINER RPCs above — no insert
-- policy on purpose, so the service role is the only path from outside.
