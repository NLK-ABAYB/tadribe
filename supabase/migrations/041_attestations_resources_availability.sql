-- Attestation de fin de formation (ind. 11)
ALTER TABLE public.certificates
  ADD COLUMN objectives_pending TEXT[],
  ADD COLUMN assessment_result TEXT;

-- Tout membre de l'organisme pouvait lire tous les certificats.
-- L'attestation, qui contient les résultats, reste entre l'organisme et le stagiaire.
ALTER POLICY "certificates_select_org" ON public.certificates
  USING (
    organization_id = public.organization_id()
    AND CASE public.user_role()
      WHEN 'apprenant' THEN enrollment_id IN (SELECT public.apprenant_enrollment_ids())
      WHEN 'apprenti' THEN enrollment_id IN (SELECT public.apprenant_enrollment_ids())
      WHEN 'entreprise' THEN certificate_type = 'realisation'
        AND enrollment_id IN (SELECT public.entreprise_enrollment_ids())
      WHEN 'formateur' THEN enrollment_id IN (
        SELECT e.id FROM public.enrollments e WHERE e.session_id IN (SELECT public.formateur_session_ids())
      )
      ELSE FALSE
    END
  );

-- Ressources pédagogiques (ind. 19) : un fichier ou un lien.
-- is_public = partagée avec les apprenants de la formation.
ALTER TABLE public.pedagogical_resources
  ADD COLUMN link_url TEXT CHECK (link_url ~* '^https?://'),
  ADD CONSTRAINT pedagogical_resources_has_content CHECK (file_url IS NOT NULL OR link_url IS NOT NULL);

ALTER POLICY "resources_public_select" ON public.pedagogical_resources
  USING (
    organization_id = public.organization_id()
    AND CASE public.user_role()
      WHEN 'formateur' THEN TRUE
      WHEN 'apprenant' THEN is_public AND (formation_id IS NULL OR formation_id IN (
        SELECT s.formation_id FROM public.sessions s WHERE s.id IN (SELECT public.apprenant_session_ids())))
      WHEN 'apprenti' THEN is_public AND (formation_id IS NULL OR formation_id IN (
        SELECT s.formation_id FROM public.sessions s WHERE s.id IN (SELECT public.apprenant_session_ids())))
      ELSE FALSE
    END
  );

CREATE INDEX idx_resources_file_url ON public.pedagogical_resources(file_url);

CREATE POLICY "documents_resource_select"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.organization_id()::text
    AND EXISTS (SELECT 1 FROM public.pedagogical_resources r WHERE r.file_url = storage.objects.name)
  );

-- Indisponibilités des formateurs, saisies par l'équipe ou par le formateur
CREATE TABLE public.trainer_unavailabilities (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  trainer_id      UUID NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  start_date      DATE NOT NULL,
  end_date        DATE NOT NULL,
  reason          TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX idx_trainer_unavailabilities ON public.trainer_unavailabilities(organization_id, start_date, end_date);
CREATE INDEX idx_trainer_unavailabilities_trainer ON public.trainer_unavailabilities(trainer_id);

ALTER TABLE public.trainer_unavailabilities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "trainer_unavailabilities_staff_all"
  ON public.trainer_unavailabilities FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.trainers t
      WHERE t.id = trainer_id AND t.organization_id = trainer_unavailabilities.organization_id
    )
  );

CREATE POLICY "trainer_unavailabilities_self_all"
  ON public.trainer_unavailabilities FOR ALL TO authenticated
  USING (
    organization_id = public.organization_id()
    AND public.user_role() = 'formateur'
    AND trainer_id IN (SELECT public.formateur_trainer_ids())
  )
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.user_role() = 'formateur'
    AND trainer_id IN (SELECT public.formateur_trainer_ids())
  );
