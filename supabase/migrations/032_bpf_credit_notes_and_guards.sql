-- Migration 032: access guards + credit notes in the BPF aggregates.
--
-- Both functions are SECURITY DEFINER and compared organization_id() with <>.
-- For a visitor without a session (or an account without an organisation) the
-- comparison is NULL, so the guard never fired and data was returned.
-- "(condition) IS NOT TRUE" also rejects NULL.
--
-- Revenue: credit notes are stored with positive amounts and are now deducted;
-- drafts are no longer counted.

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
  IF (public.organization_id() = org AND public.is_staff()) IS NOT TRUE THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  WITH
    revenue AS (
      SELECT
        COALESCE(SUM(sign * total_ht), 0)::NUMERIC(12,2)     AS total_ht,
        COALESCE(SUM(sign * total_ttc), 0)::NUMERIC(12,2)    AS total_ttc,
        COALESCE(SUM(sign * amount_paid), 0)::NUMERIC(12,2)  AS amount_paid,
        COUNT(*) FILTER (
          WHERE invoice_type = 'facture'
        )                                             AS count_issued
      FROM public.invoices,
           LATERAL (SELECT CASE WHEN invoice_type = 'avoir' THEN -1 ELSE 1 END AS sign) s
      WHERE organization_id = org
        AND issue_date BETWEEN v_start AND v_end
        AND invoice_type IN ('facture', 'avoir')
        AND status IS DISTINCT FROM 'brouillon'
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

CREATE OR REPLACE FUNCTION public.verify_audit_chain(org UUID)
RETURNS TABLE (
  broken_at   TIMESTAMPTZ,
  broken_id   UUID,
  expected    TEXT,
  found       TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  r              RECORD;
  v_prev_hash    TEXT := '';
  v_expected     TEXT;
  v_payload      TEXT;
BEGIN
  IF (public.is_admin() AND public.organization_id() = org) IS NOT TRUE THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  FOR r IN
    SELECT id, table_name, record_id, operation, actor_id, diff, prev_hash, hash, occurred_at
      FROM public.audit_log
     WHERE organization_id = org
     ORDER BY occurred_at ASC, id ASC
  LOOP
    v_payload := v_prev_hash
              || '|' || r.table_name
              || '|' || r.record_id::TEXT
              || '|' || r.operation
              || '|' || COALESCE(r.actor_id::TEXT, '')
              || '|' || r.diff::TEXT;

    v_expected := encode(digest(v_payload, 'sha256'), 'hex');

    IF r.prev_hash <> v_prev_hash OR r.hash <> v_expected THEN
      broken_at := r.occurred_at;
      broken_id := r.id;
      expected  := v_expected;
      found     := r.hash;
      RETURN NEXT;
      RETURN;
    END IF;

    v_prev_hash := r.hash;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.compute_bpf_aggregates(UUID, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.verify_audit_chain(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.compute_bpf_aggregates(UUID, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_audit_chain(UUID) TO authenticated;
