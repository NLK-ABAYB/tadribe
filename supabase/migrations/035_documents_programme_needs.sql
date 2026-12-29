-- GED : formats et taille acceptés
UPDATE storage.buckets
SET file_size_limit = 20971520,
    allowed_mime_types = ARRAY[
      'application/pdf', 'image/png', 'image/jpeg', 'image/webp',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain', 'text/csv'
    ]
WHERE id = 'documents';

-- Un apprenant ou un formateur pouvait lire tous les fichiers de son organisme.
-- Le fichier suit désormais les droits de sa ligne dans public.documents.
DROP POLICY IF EXISTS "documents_apprenant_select" ON storage.objects;
DROP POLICY IF EXISTS "documents_formateur_select" ON storage.objects;

CREATE POLICY "documents_linked_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.organization_id()::text
    AND EXISTS (SELECT 1 FROM public.documents d WHERE d.file_url = storage.objects.name)
  );

CREATE INDEX IF NOT EXISTS idx_documents_file_url ON public.documents(file_url);

-- Historique des programmes : l'ancienne version est gardée à chaque changement
CREATE OR REPLACE FUNCTION public.archive_formation_version()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (NEW.program_content, NEW.objectives) IS DISTINCT FROM (OLD.program_content, OLD.objectives) THEN
    IF COALESCE(OLD.program_content, '[]'::jsonb) <> '[]'::jsonb THEN
      INSERT INTO public.formation_versions (formation_id, version_number, program_content, objectives, created_by)
      VALUES (OLD.id, COALESCE(OLD.version, 1), OLD.program_content, OLD.objectives, auth.uid());
      NEW.version := COALESCE(OLD.version, 1) + 1;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER archive_formation_version
  BEFORE UPDATE ON public.formations
  FOR EACH ROW EXECUTE FUNCTION public.archive_formation_version();

-- Analyse des besoins (ind. 4). Table séparée de l'inscription : elle peut
-- contenir des besoins d'aménagement que l'entreprise ne doit pas lire.
CREATE TABLE public.needs_analyses (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id   UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id     UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  analysis_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  context           TEXT,
  expectations      TEXT NOT NULL,
  current_level     TEXT,
  constraints       TEXT,
  adaptations       TEXT,
  conclusion        TEXT,
  created_by        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_needs_analyses_org ON public.needs_analyses(organization_id);

CREATE TRIGGER set_updated_at_needs_analyses
  BEFORE UPDATE ON public.needs_analyses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.needs_analyses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "needs_analyses_staff_all"
  ON public.needs_analyses FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.enrollments e
      WHERE e.id = enrollment_id AND e.organization_id = needs_analyses.organization_id
    )
  );

CREATE POLICY "needs_analyses_formateur_select"
  ON public.needs_analyses FOR SELECT TO authenticated
  USING (
    organization_id = public.organization_id()
    AND public.user_role() = 'formateur'
    AND enrollment_id IN (
      SELECT e.id FROM public.enrollments e
      WHERE e.session_id IN (SELECT public.formateur_session_ids())
    )
  );
