-- AI assistant: usage log with spending limits, and regulatory news found by the monthly watch.

CREATE TABLE public.ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- NULL for the monthly watch, shared by every organization
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK (kind IN ('watch', 'formation_sheet', 'formation_program')),
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'failed')),
  input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  web_searches INTEGER NOT NULL DEFAULT 0,
  cost_usd NUMERIC(10, 4) NOT NULL DEFAULT 0,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ
);
CREATE INDEX idx_ai_usage_org ON public.ai_usage (organization_id, created_at DESC);
CREATE INDEX idx_ai_usage_created ON public.ai_usage (created_at DESC);

ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY ai_usage_select ON public.ai_usage FOR SELECT TO authenticated
  USING (public.is_staff() AND (kind = 'watch' OR organization_id = public.organization_id()));

-- Costs and technical errors stay on the server; only the edge function writes.
REVOKE ALL ON public.ai_usage FROM anon, authenticated;
GRANT SELECT (id, organization_id, user_id, kind, status, created_at, finished_at) ON public.ai_usage TO authenticated;

CREATE TABLE public.watch_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category public.watch_category NOT NULL,
  title TEXT NOT NULL,
  published_on DATE,
  source TEXT NOT NULL,
  source_url TEXT NOT NULL UNIQUE CHECK (source_url LIKE 'https://%'),
  summary TEXT NOT NULL,
  advice TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.watch_suggestions ENABLE ROW LEVEL SECURITY;
CREATE POLICY watch_suggestions_select ON public.watch_suggestions FOR SELECT TO authenticated
  USING (public.is_staff());
REVOKE ALL ON public.watch_suggestions FROM anon, authenticated;
GRANT SELECT ON public.watch_suggestions TO authenticated;

-- Books a call before it is made, so that simultaneous requests can't go over the limits.
CREATE FUNCTION public.start_ai_run(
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

  -- A call still running counts for 0.50 $
  IF (SELECT COALESCE(sum(CASE WHEN status = 'running' THEN 0.5 ELSE cost_usd END), 0)
      FROM ai_usage WHERE created_at >= v_month) >= p_monthly_budget THEN
    RETURN jsonb_build_object('refused', 'budget');
  END IF;

  IF p_kind = 'watch' THEN
    IF EXISTS (SELECT 1 FROM ai_usage WHERE kind = 'watch' AND status = 'running' AND created_at > now() - interval '10 minutes') THEN
      RETURN jsonb_build_object('refused', 'running');
    END IF;
    IF EXISTS (SELECT 1 FROM ai_usage WHERE kind = 'watch' AND status = 'done' AND created_at > now() - interval '6 days')
      OR (SELECT count(*) FROM ai_usage WHERE kind = 'watch' AND created_at > now() - interval '1 day') >= 3 THEN
      RETURN jsonb_build_object('refused', 'recent');
    END IF;
  ELSIF p_organization IS NULL THEN
    RETURN jsonb_build_object('refused', 'organization');
  ELSIF (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at >= v_month AND status <> 'failed') >= p_monthly_calls
    OR (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at > now() - interval '1 hour') >= 15 THEN
    RETURN jsonb_build_object('refused', 'quota');
  END IF;

  INSERT INTO ai_usage (kind, organization_id, user_id)
  VALUES (p_kind, CASE WHEN p_kind = 'watch' THEN NULL ELSE p_organization END, p_user)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END $$;
REVOKE ALL ON FUNCTION public.start_ai_run(TEXT, UUID, UUID, INTEGER, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_ai_run(TEXT, UUID, UUID, INTEGER, NUMERIC) TO service_role;

-- Monthly run: the database calls the edge function with a secret that only both of them can read.
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

SELECT vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ai_cron_secret');

CREATE FUNCTION public.check_ai_cron_secret(p_secret TEXT) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT decrypted_secret = p_secret FROM vault.decrypted_secrets WHERE name = 'ai_cron_secret'), false)
$$;
REVOKE ALL ON FUNCTION public.check_ai_cron_secret(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_ai_cron_secret(TEXT) TO service_role;

SELECT cron.schedule('ai-watch-monthly', '23 4 2 * *', $cron$
  SELECT net.http_post(
    url := 'https://mcyxxgjnkrmbbqshsykg.supabase.co/functions/v1/ai-assistant',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'ai_cron_secret')
    ),
    body := '{"kind": "watch"}'::jsonb
  );
$cron$);
