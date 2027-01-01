-- Trial and paid plans. Written by the `billing` edge function only, from what Stripe answers.
CREATE TABLE public.subscriptions (
  organization_id UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan TEXT CHECK (plan IN ('independant', 'equipe', 'fondateur')),
  billing_interval TEXT CHECK (billing_interval IN ('month', 'year')),
  -- impaye: Stripe is still retrying the payment, access is kept meanwhile
  status TEXT NOT NULL DEFAULT 'essai' CHECK (status IN ('essai', 'actif', 'impaye', 'termine')),
  trial_ends_at TIMESTAMPTZ NOT NULL DEFAULT now() + interval '1 month',
  current_period_end TIMESTAMPTZ,
  cancel_at TIMESTAMPTZ,
  -- Free access without limits, set by hand by the publisher
  complimentary BOOLEAN NOT NULL DEFAULT false,
  stripe_customer_id TEXT UNIQUE,
  stripe_subscription_id TEXT UNIQUE,
  terms_version TEXT,
  terms_accepted_at TIMESTAMPTZ,
  terms_accepted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscriptions_staff_select" ON public.subscriptions FOR SELECT
  USING (organization_id = public.organization_id() AND public.is_staff());
REVOKE INSERT, UPDATE, DELETE ON public.subscriptions FROM anon, authenticated;

-- Organizations created before plans existed keep free access.
INSERT INTO public.subscriptions (organization_id, complimentary) SELECT id, true FROM public.organizations;

CREATE FUNCTION public.start_trial() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO subscriptions (organization_id) VALUES (NEW.id) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.start_trial() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER start_trial AFTER INSERT ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.start_trial();

CREATE FUNCTION public.has_plan_access(p_organization UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((
    SELECT complimentary OR status IN ('actif', 'impaye') OR trial_ends_at > now()
    FROM subscriptions WHERE organization_id = p_organization
  ), false)
$$;
REVOKE ALL ON FUNCTION public.has_plan_access(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_plan_access(UUID) TO service_role;

-- Without a plan, nothing new can be started. Everything else stays open: reading, exporting,
-- and finishing what has begun (attendance, certificates, invoices, surveys).
CREATE FUNCTION public.require_plan() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF has_plan_access(NEW.organization_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Votre accès complet est terminé. Choisissez une offre dans Paramètres, Abonnement.' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.require_plan() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER require_plan BEFORE INSERT ON public.companies FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan BEFORE INSERT ON public.beneficiaries FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan BEFORE INSERT ON public.formations FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan BEFORE INSERT ON public.sessions FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan BEFORE INSERT ON public.enrollments FOR EACH ROW EXECUTE FUNCTION public.require_plan();
CREATE TRIGGER require_plan BEFORE INSERT ON public.quotes FOR EACH ROW EXECUTE FUNCTION public.require_plan();

-- One office account (administrator, manager or sales) with the single-person plans.
-- Trainers, learners and client companies are not counted.
CREATE FUNCTION public.has_free_seat(p_organization UUID, p_except UUID DEFAULT NULL) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM subscriptions
    WHERE organization_id = p_organization AND NOT complimentary
      AND status IN ('actif', 'impaye') AND plan IN ('independant', 'fondateur')
  ) OR NOT EXISTS (
    SELECT 1 FROM profiles
    WHERE organization_id = p_organization AND is_active IS NOT FALSE
      AND role IN ('admin_of', 'gestionnaire', 'commercial') AND id IS DISTINCT FROM p_except
  )
$$;
REVOKE ALL ON FUNCTION public.has_free_seat(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_free_seat(UUID, UUID) TO service_role;

CREATE FUNCTION public.limit_seats() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_office CONSTANT TEXT[] := ARRAY['admin_of', 'gestionnaire', 'commercial'];
BEGIN
  IF NEW.organization_id IS NULL OR NEW.is_active IS FALSE OR NOT (NEW.role::TEXT = ANY (v_office)) THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.organization_id = NEW.organization_id AND OLD.is_active IS NOT FALSE AND OLD.role::TEXT = ANY (v_office) THEN
      RETURN NEW;
    END IF;
  END IF;
  IF NOT has_free_seat(NEW.organization_id, NEW.id) THEN
    RAISE EXCEPTION 'Votre offre comprend un seul compte administratif. Passez à l’offre Équipe pour en ajouter.' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.limit_seats() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER limit_seats BEFORE INSERT OR UPDATE OF role, is_active, organization_id ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.limit_seats();

-- Each Docusign envelope is paid by the publisher: 2 a month in trial, 3 alone, 10 for a team. NULL = no limit.
CREATE FUNCTION public.signatures_left(p_organization UUID) RETURNS INTEGER
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN s.complimentary THEN NULL
    WHEN NOT has_plan_access(p_organization) THEN 0
    ELSE greatest(0, CASE
      WHEN s.status NOT IN ('actif', 'impaye') THEN 2
      WHEN s.plan = 'equipe' THEN 10
      ELSE 3 END - (
        SELECT count(*)::INT FROM signature_requests r
        WHERE r.organization_id = p_organization AND r.status <> 'error'
          AND r.created_at >= date_trunc('month', now())
      ))
  END
  FROM subscriptions s WHERE s.organization_id = p_organization
$$;
REVOKE ALL ON FUNCTION public.signatures_left(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.signatures_left(UUID) TO service_role;

CREATE FUNCTION public.limit_signatures() RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF signatures_left(NEW.organization_id) <= 0 THEN
    RAISE EXCEPTION 'Les signatures électroniques comprises dans votre offre sont utilisées pour ce mois-ci.' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.limit_signatures() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER limit_signatures BEFORE INSERT ON public.signature_requests
  FOR EACH ROW EXECUTE FUNCTION public.limit_signatures();

-- What the screens need before calling a paid service.
CREATE FUNCTION public.my_plan_limits() RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('access', has_plan_access(organization_id()), 'signatures_left', signatures_left(organization_id()))
$$;
REVOKE ALL ON FUNCTION public.my_plan_limits() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_plan_limits() TO authenticated;

-- Shown on the public page: how many of the 20 founder places remain.
CREATE FUNCTION public.founder_places_left() RETURNS INTEGER
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT greatest(0, 20 - count(*)::INT) FROM subscriptions WHERE plan = 'fondateur' AND status IN ('actif', 'impaye')
$$;
REVOKE ALL ON FUNCTION public.founder_places_left() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.founder_places_left() TO anon, authenticated, service_role;

-- Same function as migration 048, plus the plan check.
CREATE OR REPLACE FUNCTION public.start_ai_run(
  p_kind TEXT,
  p_organization UUID,
  p_user UUID,
  p_monthly_calls INTEGER,
  p_monthly_budget NUMERIC
) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_month TIMESTAMPTZ := date_trunc('month', now());
  v_id UUID;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('ai_usage'));

  -- A call still running counts for 0.05 $
  IF (SELECT COALESCE(sum(CASE WHEN status = 'running' THEN 0.05 ELSE cost_usd END), 0)
      FROM ai_usage WHERE created_at >= v_month) >= p_monthly_budget THEN
    RETURN jsonb_build_object('refused', 'budget');
  END IF;

  IF p_kind = 'watch' THEN
    IF EXISTS (SELECT 1 FROM ai_usage WHERE kind = 'watch' AND status = 'running' AND created_at > now() - interval '10 minutes') THEN
      RETURN jsonb_build_object('refused', 'running');
    END IF;
    -- The monthly search (no user) runs even when someone has searched a few days before
    IF (p_user IS NOT NULL AND EXISTS (
        SELECT 1 FROM ai_usage WHERE kind = 'watch' AND status = 'done' AND created_at > now() - interval '6 days'))
      OR (SELECT count(*) FROM ai_usage WHERE kind = 'watch' AND created_at > now() - interval '1 day') >= 3 THEN
      RETURN jsonb_build_object('refused', 'recent');
    END IF;
  ELSIF p_organization IS NULL THEN
    RETURN jsonb_build_object('refused', 'organization');
  ELSIF NOT has_plan_access(p_organization) THEN
    RETURN jsonb_build_object('refused', 'quota');
  ELSIF (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at >= v_month AND status <> 'failed') >= p_monthly_calls
    OR (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at > now() - interval '1 hour') >= 40 THEN
    RETURN jsonb_build_object('refused', 'quota');
  END IF;

  INSERT INTO ai_usage (kind, organization_id, user_id)
  VALUES (p_kind, CASE WHEN p_kind = 'watch' THEN NULL ELSE p_organization END, p_user)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END $$;
