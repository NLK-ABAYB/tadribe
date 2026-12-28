-- ============================================================================
-- 026_bpf_declarations.sql
-- Bilan Pédagogique et Financier (BPF) — Cerfa 10443, obligation DGEFP annuelle.
--
-- Table : public.bpf_declarations
--   Une ligne par (organisation, année civile). Statut du dossier,
--   agrégats calculés au moment de la génération (snapshot), notes du directeur.
--
-- RPC  : public.compute_bpf_aggregates(org, year)
--   Calcule à la volée depuis invoices + enrollments + sessions + formations :
--   CA HT, encaissements, nb stagiaires, heures-stagiaires, ventilation par
--   catégorie d'action (AF / BC / VAE / CFA), nb apprentis.
-- ============================================================================

CREATE TYPE public.bpf_status AS ENUM (
  'pending',    -- à préparer
  'draft',      -- en cours de préparation
  'submitted',  -- déclaré sur bilanpedagogique.travail.gouv.fr
  'archived'    -- rangé, >5 ans
);

CREATE TABLE public.bpf_declarations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  year            INTEGER NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  status          public.bpf_status NOT NULL DEFAULT 'pending',

  aggregates      JSONB,                 -- snapshot figé au moment de la génération
  generated_at    TIMESTAMPTZ,
  submitted_at    TIMESTAMPTZ,

  pdf_hash        TEXT,                  -- SHA-256 du Cerfa généré (voir document_seals)
  notes           TEXT,

  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now(),

  UNIQUE (organization_id, year)
);

CREATE INDEX bpf_org_year_idx ON public.bpf_declarations(organization_id, year DESC);

-- RPC d'agrégation ---------------------------------------------------------

CREATE OR REPLACE FUNCTION public.compute_bpf_aggregates(org UUID, bpf_year INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
  v_start DATE := make_date(bpf_year, 1, 1);
  v_end   DATE := make_date(bpf_year, 12, 31);
  v_result JSONB;
BEGIN
  IF public.organization_id() <> org OR NOT public.is_staff() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  WITH
    revenue AS (
      SELECT
        COALESCE(SUM(total_ht), 0)::NUMERIC(12,2)     AS total_ht,
        COALESCE(SUM(total_ttc), 0)::NUMERIC(12,2)    AS total_ttc,
        COALESCE(SUM(amount_paid), 0)::NUMERIC(12,2)  AS amount_paid,
        COUNT(*) FILTER (
          WHERE status IN ('emise','envoyee','payee','payee_partiellement')
        )                                             AS count_issued
      FROM public.invoices
      WHERE organization_id = org
        AND issue_date BETWEEN v_start AND v_end
        AND invoice_type = 'facture'
    ),
    enrollments_in_year AS (
      SELECT
        e.beneficiary_id,
        e.company_id,
        e.contract_type,
        f.duration_hours,
        f.category::TEXT AS category,
        b.is_apprentice,
        b.has_disability
      FROM public.enrollments e
      JOIN public.sessions s     ON s.id = e.session_id
      JOIN public.formations f   ON f.id = s.formation_id
      LEFT JOIN public.beneficiaries b ON b.id = e.beneficiary_id
      WHERE e.organization_id = org
        AND s.start_date BETWEEN v_start AND v_end
        AND (e.status IS NULL OR e.status NOT IN ('pre_inscrit','annule'))
    ),
    by_category AS (
      SELECT
        category,
        COUNT(DISTINCT beneficiary_id)::INTEGER                                         AS stagiaires,
        COALESCE(SUM(duration_hours), 0)::NUMERIC(10,2)                                 AS heures_stagiaires
      FROM enrollments_in_year
      GROUP BY category
    ),
    sessions_year AS (
      SELECT COUNT(*)::INTEGER AS count
      FROM public.sessions
      WHERE organization_id = org
        AND start_date BETWEEN v_start AND v_end
    )
  SELECT jsonb_build_object(
    'year',                    bpf_year,
    'computed_at',             now(),
    'revenue',                 (SELECT to_jsonb(revenue.*) FROM revenue),
    'sessions_count',          (SELECT count FROM sessions_year),
    'stagiaires_total',        (SELECT COUNT(DISTINCT beneficiary_id)::INTEGER FROM enrollments_in_year),
    'heures_stagiaires_total', (SELECT COALESCE(SUM(duration_hours), 0)::NUMERIC(10,2) FROM enrollments_in_year),
    'apprentis_count',         (SELECT COUNT(DISTINCT beneficiary_id)::INTEGER
                                  FROM enrollments_in_year
                                 WHERE is_apprentice = TRUE OR category = 'cfa'),
    'psh_count',               (SELECT COUNT(DISTINCT beneficiary_id)::INTEGER
                                  FROM enrollments_in_year
                                 WHERE has_disability = TRUE),
    'by_category',             (SELECT COALESCE(jsonb_agg(to_jsonb(by_category.*) ORDER BY category), '[]'::jsonb)
                                  FROM by_category)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.compute_bpf_aggregates(UUID, INTEGER) TO authenticated;

-- RLS ---------------------------------------------------------------------

ALTER TABLE public.bpf_declarations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "bpf_select_admin_staff"
  ON public.bpf_declarations
  FOR SELECT
  USING (
    organization_id = public.organization_id()
    AND public.user_role() IN ('admin_of', 'gestionnaire')
  );

CREATE POLICY "bpf_write_admin"
  ON public.bpf_declarations
  FOR ALL
  USING (
    organization_id = public.organization_id()
    AND public.is_admin()
  )
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_admin()
  );

COMMENT ON TABLE public.bpf_declarations IS
  'Bilan Pédagogique et Financier (Cerfa 10443) — obligation déclarative annuelle DGEFP. Un snapshot d''agrégats par année civile.';
