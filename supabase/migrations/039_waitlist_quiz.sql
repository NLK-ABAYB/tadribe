-- Liste d'attente d'une session. Table à part : une personne en attente ne doit
-- compter ni dans l'émargement, ni dans les enquêtes, ni dans le BPF.
CREATE TABLE public.session_waitlist (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  session_id      UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  beneficiary_id  UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'en_attente' CHECK (status IN ('en_attente', 'inscrit', 'retire')),
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_waitlist_session ON public.session_waitlist(session_id);
CREATE INDEX idx_waitlist_org ON public.session_waitlist(organization_id);
CREATE UNIQUE INDEX uq_waitlist_waiting
  ON public.session_waitlist(session_id, beneficiary_id) WHERE status = 'en_attente';

ALTER TABLE public.session_waitlist ENABLE ROW LEVEL SECURITY;

CREATE POLICY "waitlist_staff_all"
  ON public.session_waitlist FOR ALL TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id()
    AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.organization_id = session_waitlist.organization_id)
    AND EXISTS (SELECT 1 FROM public.beneficiaries b WHERE b.id = beneficiary_id AND b.organization_id = session_waitlist.organization_id)
  );

-- Inscription et sortie de la liste dans la même transaction. SECURITY INVOKER :
-- les règles RLS de l'appelant s'appliquent.
CREATE FUNCTION public.enroll_from_waitlist(p_entry UUID)
RETURNS UUID
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_entry public.session_waitlist;
  v_enrollment UUID;
BEGIN
  SELECT * INTO v_entry FROM public.session_waitlist
   WHERE id = p_entry AND status = 'en_attente' FOR UPDATE;
  IF v_entry.id IS NULL THEN
    RAISE EXCEPTION 'Cette personne n''est plus en attente';
  END IF;

  INSERT INTO public.enrollments (organization_id, session_id, beneficiary_id, company_id, status)
  SELECT v_entry.organization_id, v_entry.session_id, b.id, b.company_id, 'pre_inscrit'
    FROM public.beneficiaries b WHERE b.id = v_entry.beneficiary_id
  ON CONFLICT (session_id, beneficiary_id) DO UPDATE SET status = 'pre_inscrit'
    WHERE enrollments.status IN ('annule', 'abandonne')
  RETURNING id INTO v_enrollment;
  IF v_enrollment IS NULL THEN
    RAISE EXCEPTION 'Cette personne est déjà inscrite à la session';
  END IF;

  UPDATE public.session_waitlist SET status = 'inscrit' WHERE id = p_entry;
  RETURN v_enrollment;
END;
$$;
REVOKE ALL ON FUNCTION public.enroll_from_waitlist(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enroll_from_waitlist(UUID) TO authenticated;

-- Quiz (ind. 8 et 11). Les apprenants lisent evaluations.questions : les bonnes
-- réponses sont donc rangées à part, visibles de l'équipe seulement.
CREATE TABLE public.evaluation_answer_keys (
  evaluation_id UUID PRIMARY KEY REFERENCES public.evaluations(id) ON DELETE CASCADE,
  answers       JSONB NOT NULL
);

ALTER TABLE public.evaluation_answer_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "answer_keys_staff_all"
  ON public.evaluation_answer_keys FOR ALL TO authenticated
  USING (
    public.is_staff()
    AND EXISTS (SELECT 1 FROM public.evaluations e WHERE e.id = evaluation_id AND e.organization_id = public.organization_id())
  );

-- La note d'un quiz (sur 100) est toujours calculée ici, jamais par le navigateur.
CREATE FUNCTION public.grade_quiz_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_key JSONB;
BEGIN
  SELECT answers INTO v_key FROM public.evaluation_answer_keys WHERE evaluation_id = NEW.evaluation_id;
  IF v_key IS NOT NULL AND v_key <> '{}'::JSONB THEN
    SELECT ROUND(100.0 * COUNT(*) FILTER (WHERE NEW.answers -> k.key = k.value) / COUNT(*), 2)
      INTO NEW.score FROM jsonb_each(v_key) k;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.grade_quiz_response() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER grade_quiz_response
  BEFORE INSERT ON public.evaluation_responses
  FOR EACH ROW EXECUTE FUNCTION public.grade_quiz_response();

-- Questions et corrigé enregistrés ensemble, tant que personne n'a répondu.
CREATE FUNCTION public.save_quiz(p_evaluation UUID, p_questions JSONB, p_answers JSONB)
RETURNS VOID
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.evaluation_responses WHERE evaluation_id = p_evaluation) THEN
    RAISE EXCEPTION 'Une réponse a déjà été reçue : les questions ne sont plus modifiables';
  END IF;
  UPDATE public.evaluations SET questions = p_questions WHERE id = p_evaluation;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Évaluation introuvable';
  END IF;
  INSERT INTO public.evaluation_answer_keys (evaluation_id, answers) VALUES (p_evaluation, p_answers)
  ON CONFLICT (evaluation_id) DO UPDATE SET answers = EXCLUDED.answers;
END;
$$;
REVOKE ALL ON FUNCTION public.save_quiz(UUID, JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_quiz(UUID, JSONB, JSONB) TO authenticated;
