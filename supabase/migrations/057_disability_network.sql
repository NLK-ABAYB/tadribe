-- Réseau handicap (ind. 26) : carnet de partenaires lisible par toute l'équipe,
-- formateurs compris, et contrôle d'accessibilité de chaque lieu.
CREATE TABLE public.disability_partners (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name            TEXT NOT NULL CHECK (btrim(name) <> ''),
  missions        TEXT[] NOT NULL DEFAULT '{}'
    CHECK (missions <@ ARRAY['conseil', 'financement', 'orientation', 'reconnaissance', 'sensibilisation']),
  contact_name    TEXT,
  phone           TEXT,
  email           TEXT,
  website         TEXT CHECK (website ~* '^https?://'),
  notes           TEXT,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  -- Date à laquelle l'équipe a vérifié les coordonnées.
  checked_on      DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_disability_partners_org ON public.disability_partners(organization_id);
ALTER TABLE public.disability_partners ENABLE ROW LEVEL SECURITY;
CREATE POLICY disability_partners_staff ON public.disability_partners FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (organization_id = public.organization_id() AND public.is_staff());
CREATE POLICY disability_partners_formateur ON public.disability_partners FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.user_role() = 'formateur');
REVOKE ALL ON public.disability_partners FROM anon;

-- Partenaire sollicité pour une adaptation : preuve du recours au réseau.
ALTER TABLE public.individual_adaptations
  ADD COLUMN disability_partner_id UUID REFERENCES public.disability_partners(id) ON DELETE SET NULL;
CREATE INDEX idx_adaptations_disability_partner ON public.individual_adaptations(disability_partner_id)
  WHERE disability_partner_id IS NOT NULL;
ALTER POLICY adaptations_staff_all ON public.individual_adaptations
  WITH CHECK (
    public.is_staff()
    AND EXISTS (SELECT 1 FROM public.enrollments e WHERE e.id = enrollment_id AND e.organization_id = public.organization_id())
    AND (disability_partner_id IS NULL OR EXISTS (
      SELECT 1 FROM public.disability_partners p WHERE p.id = disability_partner_id AND p.organization_id = public.organization_id()))
  );

-- { point contrôlé: 'oui' | 'non' | 'sans_objet' }. is_accessible est déduit de ce contrôle.
ALTER TABLE public.locations
  ADD COLUMN accessibility_checks JSONB NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(accessibility_checks) = 'object'),
  ADD COLUMN accessibility_checked_on DATE,
  ADD COLUMN accessibility_plan TEXT;
