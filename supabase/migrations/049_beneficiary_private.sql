-- An employer reads its employees' rows in beneficiaries, and row level security cannot hide a column:
-- disability information and internal notes move to a table that employers and trainees never read.
CREATE TABLE public.beneficiary_private (
  id                 UUID PRIMARY KEY REFERENCES public.beneficiaries(id) ON DELETE CASCADE,
  organization_id    UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  has_disability     BOOLEAN NOT NULL DEFAULT FALSE,
  disability_details TEXT,
  disability_consent BOOLEAN NOT NULL DEFAULT FALSE,
  notes              TEXT
);
CREATE INDEX idx_beneficiary_private_org ON public.beneficiary_private(organization_id);

INSERT INTO public.beneficiary_private (id, organization_id, has_disability, disability_details, disability_consent, notes)
SELECT id, organization_id, COALESCE(has_disability, FALSE), disability_details, COALESCE(disability_consent, FALSE), notes
FROM public.beneficiaries
WHERE has_disability OR disability_consent OR disability_details IS NOT NULL OR notes IS NOT NULL;

UPDATE public.beneficiaries
SET has_disability = FALSE, disability_details = NULL, disability_consent = FALSE, notes = NULL
WHERE has_disability OR disability_consent OR disability_details IS NOT NULL OR notes IS NOT NULL;

ALTER TABLE public.beneficiaries ADD CONSTRAINT beneficiaries_private_moved CHECK (
  has_disability IS NOT TRUE AND disability_consent IS NOT TRUE AND disability_details IS NULL AND notes IS NULL
);

ALTER TABLE public.beneficiary_private ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.beneficiary_private FROM anon;

CREATE POLICY beneficiary_private_staff ON public.beneficiary_private FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.beneficiaries b WHERE b.id = beneficiary_private.id AND b.organization_id = beneficiary_private.organization_id)
  );

-- The trainer only for the trainees of their own sessions
CREATE POLICY beneficiary_private_formateur ON public.beneficiary_private FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'formateur'
    AND id IN (SELECT e.beneficiary_id FROM public.enrollments e WHERE e.session_id IN (SELECT public.formateur_session_ids()))
  );

CREATE TRIGGER audit_beneficiary_private
  AFTER INSERT OR UPDATE OR DELETE ON public.beneficiary_private
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- The BPF counts trainees with a disability: same function, new source
DO $$
DECLARE def TEXT := pg_get_functiondef('public.compute_bpf_aggregates(uuid, integer)'::regprocedure);
        changed TEXT;
BEGIN
  changed := replace(def, 'b.has_disability', 'p.has_disability');
  changed := replace(changed,
    'LEFT JOIN public.beneficiaries b ON b.id = e.beneficiary_id',
    'LEFT JOIN public.beneficiaries b ON b.id = e.beneficiary_id
      LEFT JOIN public.beneficiary_private p ON p.id = e.beneficiary_id');
  IF changed NOT LIKE '%p.has_disability%' OR changed NOT LIKE '%beneficiary_private p%' THEN
    RAISE EXCEPTION 'compute_bpf_aggregates not updated';
  END IF;
  EXECUTE changed;
END $$;
