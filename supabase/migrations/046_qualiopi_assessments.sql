-- Évaluation d'un indicateur Qualiopi par l'organisme, quand les données du CRM
-- ne suffisent pas à le prouver (référentiel de novembre 2026 : 33 indicateurs).
-- Une seule ligne par indicateur ; status NULL = s'en tenir au calcul automatique.
CREATE TABLE public.qualiopi_assessments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id  UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  indicator_number INTEGER NOT NULL CHECK (indicator_number BETWEEN 1 AND 33),
  status           TEXT CHECK (status IN ('conforme', 'partiel', 'non_conforme', 'non_applicable')),
  evidence         TEXT,
  assessed_at      DATE NOT NULL DEFAULT CURRENT_DATE,
  assessed_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, indicator_number),
  -- Se déclarer conforme, ou non concerné, demande une justification.
  CHECK (status IS NULL OR status IN ('partiel', 'non_conforme') OR length(btrim(coalesce(evidence, ''))) > 0)
);

CREATE TRIGGER set_updated_at_qualiopi_assessments
  BEFORE UPDATE ON public.qualiopi_assessments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER audit_qualiopi_assessments
  AFTER INSERT OR UPDATE OR DELETE ON public.qualiopi_assessments
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

ALTER TABLE public.qualiopi_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qualiopi_assessments_staff_select"
  ON public.qualiopi_assessments FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff());

CREATE POLICY "qualiopi_assessments_manager_insert"
  ON public.qualiopi_assessments FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'));

CREATE POLICY "qualiopi_assessments_manager_update"
  ON public.qualiopi_assessments FOR UPDATE TO authenticated
  USING (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'))
  WITH CHECK (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'));
