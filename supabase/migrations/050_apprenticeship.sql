-- Apprenticeship follow-up (indicators 13 and 15): logbook shared by the centre, the apprentice and the employer,
-- company visits, and what each apprentice was told on arrival.
ALTER TABLE public.enrollments ADD COLUMN apprentice_checklist JSONB NOT NULL DEFAULT '{}'
  CHECK (jsonb_typeof(apprentice_checklist) = 'object');

CREATE TABLE public.apprenticeship_periods (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id         UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  period_start          DATE NOT NULL,
  period_end            DATE NOT NULL,
  centre_work           TEXT NOT NULL CHECK (btrim(centre_work) <> ''),
  company_work          TEXT NOT NULL CHECK (btrim(company_work) <> ''),
  next_goals            TEXT,
  apprentice_comment    TEXT,
  apprentice_comment_at TIMESTAMPTZ,
  tutor_comment         TEXT,
  tutor_comment_at      TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);
CREATE INDEX idx_apprenticeship_periods_enrollment ON public.apprenticeship_periods(enrollment_id, period_start);
CREATE INDEX idx_apprenticeship_periods_org ON public.apprenticeship_periods(organization_id);

ALTER TABLE public.apprenticeship_periods ENABLE ROW LEVEL SECURITY;

-- The centre cannot write what the apprentice or the employer says: those columns go through the function below
REVOKE ALL ON public.apprenticeship_periods FROM anon, authenticated;
GRANT SELECT ON public.apprenticeship_periods TO authenticated;
GRANT INSERT (organization_id, enrollment_id, period_start, period_end, centre_work, company_work, next_goals)
  ON public.apprenticeship_periods TO authenticated;
GRANT UPDATE (period_start, period_end, centre_work, company_work, next_goals)
  ON public.apprenticeship_periods TO authenticated;

CREATE POLICY periods_staff ON public.apprenticeship_periods FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
  );

CREATE POLICY periods_formateur ON public.apprenticeship_periods FOR ALL
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'formateur'
    AND enrollment_id IN (SELECT e.id FROM public.enrollments e WHERE e.session_id IN (SELECT public.formateur_session_ids()))
  );

CREATE POLICY periods_learner ON public.apprenticeship_periods FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() IN ('apprenant', 'apprenti')
    AND enrollment_id IN (SELECT public.apprenant_enrollment_ids())
  );

CREATE POLICY periods_entreprise ON public.apprenticeship_periods FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'entreprise'
    AND enrollment_id IN (SELECT public.entreprise_enrollment_ids())
  );

CREATE TRIGGER audit_apprenticeship_periods
  AFTER INSERT OR UPDATE OR DELETE ON public.apprenticeship_periods
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE FUNCTION public.comment_apprenticeship_period(p_period UUID, p_comment TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_enrollment UUID;
  v_comment TEXT := NULLIF(btrim(p_comment), '');
BEGIN
  IF v_comment IS NULL OR length(v_comment) > 5000 THEN
    RAISE EXCEPTION 'Commentaire vide ou trop long';
  END IF;
  SELECT enrollment_id INTO v_enrollment FROM public.apprenticeship_periods
  WHERE id = p_period AND organization_id = public.organization_id();

  IF (public.user_role() IN ('apprenant', 'apprenti')
      AND v_enrollment IN (SELECT public.apprenant_enrollment_ids())) IS TRUE THEN
    UPDATE public.apprenticeship_periods SET apprentice_comment = v_comment, apprentice_comment_at = now() WHERE id = p_period;
  ELSIF (public.user_role() = 'entreprise'
      AND v_enrollment IN (SELECT public.entreprise_enrollment_ids())) IS TRUE THEN
    UPDATE public.apprenticeship_periods SET tutor_comment = v_comment, tutor_comment_at = now() WHERE id = p_period;
  ELSE
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.comment_apprenticeship_period(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.comment_apprenticeship_period(UUID, TEXT) TO authenticated;

-- Visits: the table exists since migration 008
REVOKE ALL ON public.apprentice_visits FROM anon;
ALTER TABLE public.apprentice_visits
  ALTER COLUMN visit_type SET DEFAULT 'entreprise',
  ADD CONSTRAINT apprentice_visits_type CHECK (visit_type IN ('entreprise', 'visio', 'telephone', 'centre'));

ALTER POLICY visits_staff_all ON public.apprentice_visits
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
  );
ALTER POLICY visits_formateur_all ON public.apprentice_visits
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'formateur'
    AND enrollment_id IN (SELECT e.id FROM public.enrollments e WHERE e.session_id IN (SELECT public.formateur_session_ids()))
  );
ALTER POLICY visits_apprenti_select ON public.apprentice_visits
  USING (
    organization_id = public.organization_id() AND public.user_role() IN ('apprenant', 'apprenti')
    AND enrollment_id IN (SELECT public.apprenant_enrollment_ids())
  );

CREATE TRIGGER audit_apprentice_visits
  AFTER INSERT OR UPDATE OR DELETE ON public.apprentice_visits
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
