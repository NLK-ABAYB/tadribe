-- Certifications RNCP/RS saisies par chaque organisme. Une ligne sans organisme
-- reste un référentiel commun, modifiable par migration seulement.
ALTER TABLE public.certifications
  ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;

CREATE INDEX idx_certifications_org ON public.certifications(organization_id);
CREATE UNIQUE INDEX uq_certifications_org_code ON public.certifications(organization_id, registry, code);

ALTER POLICY "certifications_select_all" ON public.certifications
  USING (organization_id IS NULL OR organization_id = public.organization_id());

CREATE POLICY "certifications_staff_all"
  ON public.certifications FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (organization_id = public.organization_id() AND public.is_staff());

-- Relances après une absence non justifiée (J+1, J+3, J+7), une ligne par relance faite.
CREATE TABLE public.absence_reminders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id   UUID NOT NULL REFERENCES public.enrollments(id) ON DELETE CASCADE,
  sent_on         DATE NOT NULL DEFAULT CURRENT_DATE,
  channel         TEXT NOT NULL CHECK (channel IN ('email', 'telephone')),
  sent_by         UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_absence_reminders_enrollment ON public.absence_reminders(enrollment_id);
CREATE INDEX idx_absence_reminders_org ON public.absence_reminders(organization_id);

ALTER TABLE public.absence_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "absence_reminders_staff_all"
  ON public.absence_reminders FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = absence_reminders.organization_id)
  );
