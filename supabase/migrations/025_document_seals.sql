-- ============================================================================
-- 025_document_seals.sql
-- Preuve numérique scellée pour les documents générés (PDF).
--
-- Chaque fois qu'un document légal (devis, facture, convention, certificat,
-- feuille d'émargement) est généré côté client, le hash SHA-256 du fichier
-- est stocké ici, avec un jeton de vérification public. N'importe qui ayant
-- le jeton + le fichier original peut vérifier son intégrité via la RPC
-- public.verify_document_seal, sans authentification.
--
-- Pas de TSA RGS* en v1 : on garde la trace complète pour y greffer un
-- horodatage qualifié plus tard (ts_authority + ts_proof prévus).
-- ============================================================================

CREATE TYPE public.document_seal_type AS ENUM (
  'quote',
  'invoice',
  'convention',
  'certificate',
  'attendance_sheet',
  'convocation'
);

CREATE TABLE public.document_seals (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id    UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  document_type      public.document_seal_type NOT NULL,
  document_id        UUID NOT NULL,

  file_hash          TEXT NOT NULL,        -- SHA-256 hex
  file_size          BIGINT,

  verification_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),

  sealed_by          UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sealed_at          TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Horodatage qualifié (branchement TSA RGS* ultérieur).
  ts_authority       TEXT,
  ts_proof           JSONB
);

CREATE INDEX document_seals_doc_idx
  ON public.document_seals(document_type, document_id, sealed_at DESC);

CREATE INDEX document_seals_org_idx
  ON public.document_seals(organization_id, sealed_at DESC);

-- RPC de vérification publique ----------------------------------------------
--
-- Prend un token (dans l'URL : /verifier/{token}) + le hash SHA-256 calculé
-- par le navigateur. Renvoie le verdict et quelques métadonnées non-sensibles.
-- Pas d'auth : la preuve doit être vérifiable par un auditeur extérieur.

CREATE OR REPLACE FUNCTION public.verify_document_seal(
  token           UUID,
  submitted_hash  TEXT
)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT CASE
    WHEN s.id IS NULL THEN
      jsonb_build_object('verdict', 'unknown_token')
    WHEN lower(s.file_hash) = lower(submitted_hash) THEN
      jsonb_build_object(
        'verdict',       'match',
        'document_type', s.document_type,
        'sealed_at',     s.sealed_at,
        'file_size',     s.file_size
      )
    ELSE
      jsonb_build_object(
        'verdict',       'hash_mismatch',
        'document_type', s.document_type,
        'sealed_at',     s.sealed_at
      )
  END
  FROM public.document_seals s
  WHERE s.verification_token = verify_document_seal.token;
$$;

GRANT EXECUTE ON FUNCTION public.verify_document_seal(UUID, TEXT) TO anon, authenticated;

-- RLS ------------------------------------------------------------------------

ALTER TABLE public.document_seals ENABLE ROW LEVEL SECURITY;

-- Lecture : staff (admin + gestionnaire + commercial pour les devis/factures).
CREATE POLICY "document_seals_select_staff"
  ON public.document_seals
  FOR SELECT
  USING (
    organization_id = public.organization_id()
    AND public.is_staff()
  );

-- Écriture : le staff peut sceller un document de son organisation.
CREATE POLICY "document_seals_insert_staff"
  ON public.document_seals
  FOR INSERT
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_staff()
  );

-- Pas d'UPDATE / DELETE : un sceau est immuable. Pour « resceller » un doc
-- modifié, on INSERT un nouveau sceau ; l'historique reste visible.

COMMENT ON TABLE public.document_seals IS
  'Sceaux cryptographiques sur les PDFs générés. file_hash est le SHA-256 calculé côté client. verification_token sert d''URL publique /verifier/{token}.';
