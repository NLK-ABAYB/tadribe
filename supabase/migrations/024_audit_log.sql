-- ============================================================================
-- 024_audit_log.sql
-- Audit trail générique avec chaînage cryptographique (SHA-256) par organisme.
--
-- Table : public.audit_log
--   - Chaque mutation (INSERT / UPDATE / DELETE) sur les tables surveillées
--     écrit une ligne : qui, quand, quoi (diff before/after), d'où (ip/ua),
--     et un hash chaîné à la ligne précédente de la même organisation.
--   - Un verrou applicatif par organisation (pg_advisory_xact_lock) garantit
--     qu'il n'y a pas de fork de chaîne lors d'inserts concurrents.
--
-- Fonction : public.log_audit()
--   - Trigger générique AFTER INSERT/UPDATE/DELETE.
--   - Extrait organization_id et id de la ligne via to_jsonb().
--   - Calcule le nouveau hash : sha256(prev_hash || payload_json).
--
-- Fonction : public.verify_audit_chain(org uuid)
--   - Retourne la première ligne dont le hash ne colle plus (ou NULL si OK).
--
-- RLS : lecture seule, réservée à admin_of + gestionnaire de l'organisation
--       (les mutations ne passent jamais par le client applicatif).
-- ============================================================================

-- Table principale ----------------------------------------------------------

CREATE TABLE public.audit_log (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,

  actor_id        UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role      public.user_role,

  table_name      TEXT NOT NULL,
  record_id       UUID,
  operation       TEXT NOT NULL CHECK (operation IN ('INSERT', 'UPDATE', 'DELETE')),

  diff            JSONB NOT NULL,

  prev_hash       TEXT NOT NULL,
  hash            TEXT NOT NULL,

  occurred_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX audit_log_org_time_idx
  ON public.audit_log (organization_id, occurred_at DESC);

CREATE INDEX audit_log_record_idx
  ON public.audit_log (table_name, record_id);

CREATE INDEX audit_log_actor_idx
  ON public.audit_log (actor_id, occurred_at DESC);

-- Trigger function ----------------------------------------------------------

CREATE OR REPLACE FUNCTION public.log_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row_new   JSONB := CASE WHEN TG_OP <> 'DELETE' THEN to_jsonb(NEW) END;
  v_row_old   JSONB := CASE WHEN TG_OP <> 'INSERT' THEN to_jsonb(OLD) END;
  v_org_id    UUID;
  v_record_id UUID;
  v_diff      JSONB;
  v_prev_hash TEXT;
  v_payload   TEXT;
  v_hash      TEXT;
BEGIN
  -- organization_id et id depuis la ligne (NEW en INSERT/UPDATE, OLD en DELETE)
  v_org_id    := COALESCE(
                   (v_row_new->>'organization_id')::UUID,
                   (v_row_old->>'organization_id')::UUID
                 );
  v_record_id := COALESCE(
                   (v_row_new->>'id')::UUID,
                   (v_row_old->>'id')::UUID
                 );

  -- Table sans organization_id ou sans id : on n'audite pas (sécurité par défaut).
  IF v_org_id IS NULL OR v_record_id IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Diff complet (before + after). Simple et restaurable ; coût acceptable.
  v_diff := jsonb_build_object(
    'before', v_row_old,
    'after',  v_row_new
  );

  -- Sérialisation du verrou pour la chaîne hash de cette organisation.
  PERFORM pg_advisory_xact_lock(hashtext('tadribe_audit_' || v_org_id::TEXT));

  SELECT hash
    INTO v_prev_hash
    FROM public.audit_log
   WHERE organization_id = v_org_id
   ORDER BY occurred_at DESC, id DESC
   LIMIT 1;

  v_prev_hash := COALESCE(v_prev_hash, '');

  -- Payload canonique → hash. On signe aussi le prev_hash pour chaîner.
  v_payload := v_prev_hash
            || '|' || TG_TABLE_NAME
            || '|' || v_record_id::TEXT
            || '|' || TG_OP
            || '|' || COALESCE(auth.uid()::TEXT, '')
            || '|' || v_diff::TEXT;

  v_hash := encode(digest(v_payload, 'sha256'), 'hex');

  INSERT INTO public.audit_log (
    organization_id, actor_id, actor_role,
    table_name,      record_id, operation,
    diff,            prev_hash, hash
  ) VALUES (
    v_org_id,
    auth.uid(),
    public.user_role(),
    TG_TABLE_NAME,
    v_record_id,
    TG_OP,
    v_diff,
    v_prev_hash,
    v_hash
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Attachement aux tables surveillées ----------------------------------------
--
-- Portée Qualiopi : les opérations qui doivent être défendables en audit —
-- inscriptions, documents légaux, émargement, évaluations, flux financier,
-- changements de rôle, réclamations, actions correctives.

CREATE TRIGGER audit_enrollments
  AFTER INSERT OR UPDATE OR DELETE ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- Attendances n'avait pas de colonne organization_id ; on l'ajoute ici pour
-- permettre l'audit (Qualiopi ind. 12). Dénormalisé : rempli depuis
-- enrollments.organization_id via trigger BEFORE, et backfillé une fois.
ALTER TABLE public.attendances
  ADD COLUMN organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE;

UPDATE public.attendances a
   SET organization_id = e.organization_id
  FROM public.enrollments e
 WHERE a.enrollment_id = e.id
   AND a.organization_id IS NULL;

ALTER TABLE public.attendances
  ALTER COLUMN organization_id SET NOT NULL;

CREATE INDEX attendances_org_idx ON public.attendances(organization_id);

CREATE OR REPLACE FUNCTION public.attendances_fill_org()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    SELECT organization_id INTO NEW.organization_id
      FROM public.enrollments
     WHERE id = NEW.enrollment_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER attendances_set_org
  BEFORE INSERT OR UPDATE ON public.attendances
  FOR EACH ROW EXECUTE FUNCTION public.attendances_fill_org();

CREATE TRIGGER audit_attendances
  AFTER INSERT OR UPDATE OR DELETE ON public.attendances
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_invoices
  AFTER INSERT OR UPDATE OR DELETE ON public.invoices
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_quotes
  AFTER INSERT OR UPDATE OR DELETE ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_payments
  AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_certificates
  AFTER INSERT OR UPDATE OR DELETE ON public.certificates
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_evaluations
  AFTER INSERT OR UPDATE OR DELETE ON public.evaluations
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_complaints
  AFTER INSERT OR UPDATE OR DELETE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_improvement_actions
  AFTER INSERT OR UPDATE OR DELETE ON public.improvement_actions
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_beneficiaries
  AFTER INSERT OR UPDATE OR DELETE ON public.beneficiaries
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

CREATE TRIGGER audit_profiles
  AFTER INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- Convention : couvre la signature + la dépose des documents légaux.
CREATE TRIGGER audit_conventions
  AFTER INSERT OR UPDATE OR DELETE ON public.conventions
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

-- Vérificateur de chaîne -----------------------------------------------------
--
-- Rejoue le hash de chaque ligne d'une organisation dans l'ordre chronologique
-- et renvoie la première rupture (NULL si la chaîne est intègre).
-- Admin uniquement : la fonction vérifie la position de l'appelant.

CREATE OR REPLACE FUNCTION public.verify_audit_chain(org UUID)
RETURNS TABLE (
  broken_at   TIMESTAMPTZ,
  broken_id   UUID,
  expected    TEXT,
  found       TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r              RECORD;
  v_prev_hash    TEXT := '';
  v_expected     TEXT;
  v_payload      TEXT;
BEGIN
  IF NOT public.is_admin() OR public.organization_id() <> org THEN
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

-- RLS ------------------------------------------------------------------------

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- Lecture : staff admin + gestionnaire de l'organisation. Pas plus — le log
-- peut contenir des infos sensibles (changements de rôle, diffs bénéficiaires).
CREATE POLICY "audit_select_admin_staff"
  ON public.audit_log
  FOR SELECT
  USING (
    organization_id = public.organization_id()
    AND public.user_role() IN ('admin_of', 'gestionnaire')
  );

-- Pas de policy INSERT/UPDATE/DELETE : seules les fonctions SECURITY DEFINER
-- (le trigger log_audit) peuvent écrire. Les clients n'ont aucun accès direct.

COMMENT ON TABLE public.audit_log IS
  'Journal d''audit cryptographique par organisation. Écrit uniquement par le trigger public.log_audit. Lecture admin_of + gestionnaire.';
