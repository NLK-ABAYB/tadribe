-- AI drafts for quality: survey analysis, complaints, quality reviews.

ALTER TABLE public.ai_usage
  DROP CONSTRAINT ai_usage_kind_check,
  ADD CONSTRAINT ai_usage_kind_check CHECK (kind IN (
    'watch', 'formation_sheet', 'formation_program', 'survey_analysis', 'complaint_help', 'review_draft'));

-- The team's reading of a survey (ind. 30). Its own table: learners and trainers can read evaluations.
CREATE TABLE public.evaluation_analyses (
  evaluation_id UUID PRIMARY KEY REFERENCES public.evaluations(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (btrim(content) <> ''),
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.evaluation_analyses ENABLE ROW LEVEL SECURITY;
CREATE POLICY evaluation_analyses_staff ON public.evaluation_analyses FOR ALL TO authenticated
  USING (
    public.is_staff()
    AND EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.organization_id = public.organization_id())
  );
REVOKE ALL ON public.evaluation_analyses FROM anon;

-- Same function as in 047, with limits that match the price of a lighter model.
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
  ELSIF (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at >= v_month AND status <> 'failed') >= p_monthly_calls
    OR (SELECT count(*) FROM ai_usage WHERE organization_id = p_organization AND created_at > now() - interval '1 hour') >= 40 THEN
    RETURN jsonb_build_object('refused', 'quota');
  END IF;

  INSERT INTO ai_usage (kind, organization_id, user_id)
  VALUES (p_kind, CASE WHEN p_kind = 'watch' THEN NULL ELSE p_organization END, p_user)
  RETURNING id INTO v_id;
  RETURN jsonb_build_object('id', v_id);
END $$;
