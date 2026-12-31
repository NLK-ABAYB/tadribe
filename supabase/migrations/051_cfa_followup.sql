-- Improvement council (indicator 20), support and break-ups (14), exams (16), outcomes after training (29)

ALTER TABLE public.quality_reviews
  ADD COLUMN kind TEXT NOT NULL DEFAULT 'qualite' CHECK (kind IN ('qualite', 'conseil')),
  ADD COLUMN external_participants TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN represented TEXT[] NOT NULL DEFAULT '{}'
    CHECK (represented <@ ARRAY['apprentis', 'formateurs', 'entreprises']);

-- Projects and events: citizenship and support, or access to employment
CREATE TABLE public.support_actions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  kind            TEXT NOT NULL CHECK (kind IN ('accompagnement', 'insertion')),
  title           TEXT NOT NULL CHECK (btrim(title) <> ''),
  action_date     DATE NOT NULL,
  description     TEXT,
  partners        TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_support_actions_org ON public.support_actions(organization_id, action_date);
ALTER TABLE public.support_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_actions_staff ON public.support_actions FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (organization_id = public.organization_id() AND public.is_staff());

-- Difficulties, violence, discrimination: administrators and managers only
CREATE TABLE public.support_cases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id   UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  reported_on     DATE NOT NULL,
  reason          TEXT NOT NULL CHECK (reason IN ('difficultes', 'violences', 'discrimination', 'rupture', 'autre')),
  description     TEXT NOT NULL CHECK (btrim(description) <> ''),
  handled_on      DATE,
  handling        TEXT,
  closed_on       DATE,
  outcome         TEXT CHECK (outcome IN ('poursuite', 'nouvel_employeur', 'rupture', 'autre')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((handled_on IS NULL) = (NULLIF(btrim(handling), '') IS NULL)),
  CHECK (closed_on IS NULL OR (handled_on IS NOT NULL AND outcome IS NOT NULL)),
  CHECK (handled_on >= reported_on),
  CHECK (closed_on >= reported_on)
);
CREATE INDEX idx_support_cases_org ON public.support_cases(organization_id, reported_on);
CREATE INDEX idx_support_cases_enrollment ON public.support_cases(enrollment_id);
ALTER TABLE public.support_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_cases_managers ON public.support_cases FOR ALL
  USING (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'))
  WITH CHECK (
    organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire')
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
  );

-- Exams: read by the team, the trainer and the candidate, not by the employer
CREATE TABLE public.exams (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id         UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  title                 TEXT NOT NULL CHECK (btrim(title) <> ''),
  exam_date             DATE NOT NULL,
  registration_deadline DATE,
  registered_on         DATE,
  place                 TEXT,
  instructions          TEXT,
  result                TEXT CHECK (result IN ('obtenu', 'partiel', 'non_obtenu', 'absent')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (registration_deadline <= exam_date)
);
CREATE INDEX idx_exams_org ON public.exams(organization_id, exam_date);
CREATE INDEX idx_exams_enrollment ON public.exams(enrollment_id);
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
CREATE POLICY exams_staff ON public.exams FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
  );
CREATE POLICY exams_formateur ON public.exams FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'formateur'
    AND enrollment_id IN (SELECT e.id FROM public.enrollments e WHERE e.session_id IN (SELECT public.formateur_session_ids()))
  );
CREATE POLICY exams_learner ON public.exams FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() IN ('apprenant', 'apprenti')
    AND enrollment_id IN (SELECT public.apprenant_enrollment_ids())
  );

-- What became of each person 3, 6 and 12 months later
CREATE TABLE public.outcome_followups (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id   UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  months          SMALLINT NOT NULL CHECK (months IN (3, 6, 12)),
  answered_on     DATE NOT NULL,
  situation       TEXT NOT NULL CHECK (situation IN
    ('emploi_durable', 'emploi_court', 'alternance', 'etudes', 'recherche', 'autre', 'sans_reponse')),
  related         BOOLEAN,
  comment         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (enrollment_id, months)
);
CREATE INDEX idx_outcome_followups_org ON public.outcome_followups(organization_id);
ALTER TABLE public.outcome_followups ENABLE ROW LEVEL SECURITY;
CREATE POLICY outcome_followups_staff ON public.outcome_followups FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
  );

REVOKE ALL ON public.support_actions, public.support_cases, public.exams, public.outcome_followups FROM anon;

CREATE TRIGGER audit_support_cases AFTER INSERT OR UPDATE OR DELETE ON public.support_cases
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER audit_exams AFTER INSERT OR UPDATE OR DELETE ON public.exams
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
CREATE TRIGGER audit_outcome_followups AFTER INSERT OR UPDATE OR DELETE ON public.outcome_followups
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();
