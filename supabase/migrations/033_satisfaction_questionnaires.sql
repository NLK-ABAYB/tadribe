-- Migration 033: usable satisfaction questionnaires (Qualiopi ind. 30).
-- Dependances : 005 (sessions, enrollments), 007 (evaluations)

ALTER TABLE public.evaluations
  ADD COLUMN public_token UUID NOT NULL UNIQUE DEFAULT gen_random_uuid();

CREATE UNIQUE INDEX uq_eval_resp_beneficiary
  ON public.evaluation_responses(evaluation_id, beneficiary_id)
  WHERE beneficiary_id IS NOT NULL;

-- A satisfaction survey created without questions gets the standard ones.
CREATE OR REPLACE FUNCTION public.fill_default_questions()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.questions = '[]'::JSONB AND NEW.eval_type = 'satisfaction_chaud' THEN
    NEW.questions := '[
      {"id":"q1","text":"Les objectifs annoncés ont été atteints","type":"rating","scale":5},
      {"id":"q2","text":"Le contenu correspond à mes attentes","type":"rating","scale":5},
      {"id":"q3","text":"La pédagogie du formateur m''a aidé à apprendre","type":"rating","scale":5},
      {"id":"q4","text":"Les supports et exercices sont utiles","type":"rating","scale":5},
      {"id":"q5","text":"L''organisation et l''accueil étaient satisfaisants","type":"rating","scale":5},
      {"id":"q6","text":"Je recommanderais cette formation","type":"rating","scale":5},
      {"id":"q7","text":"Que pourrions-nous améliorer ?","type":"text"}
    ]'::JSONB;
  ELSIF NEW.questions = '[]'::JSONB AND NEW.eval_type = 'satisfaction_froid' THEN
    NEW.questions := '[
      {"id":"q1","text":"J''utilise dans mon travail ce que j''ai appris","type":"rating","scale":5},
      {"id":"q2","text":"La formation a amélioré ma façon de travailler","type":"rating","scale":5},
      {"id":"q3","text":"Avec le recul, je recommanderais cette formation","type":"rating","scale":5},
      {"id":"q4","text":"Qu''est-ce qui vous a manqué pour appliquer vos acquis ?","type":"text"}
    ]'::JSONB;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER fill_default_questions
  BEFORE INSERT ON public.evaluations
  FOR EACH ROW EXECUTE FUNCTION public.fill_default_questions();

-- Closing a session opens its end-of-training survey.
CREATE OR REPLACE FUNCTION public.open_satisfaction_survey()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.evaluations (organization_id, session_id, formation_id, eval_type, title, scheduled_date)
  SELECT NEW.organization_id, NEW.id, NEW.formation_id, 'satisfaction_chaud',
         'Satisfaction : ' || f.title, NEW.end_date
    FROM public.formations f
   WHERE f.id = NEW.formation_id
     AND NOT EXISTS (
       SELECT 1 FROM public.evaluations e
        WHERE e.session_id = NEW.id AND e.eval_type = 'satisfaction_chaud'
     );
  RETURN NEW;
END;
$$;

CREATE TRIGGER open_satisfaction_survey
  AFTER UPDATE OF status ON public.sessions
  FOR EACH ROW
  WHEN (NEW.status = 'terminee' AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.open_satisfaction_survey();

-- Public, anonymous access through the survey link ------------------------

CREATE OR REPLACE FUNCTION public.get_public_survey(token UUID)
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT jsonb_build_object(
           'title', e.title,
           'description', e.description,
           'questions', e.questions,
           'formation', f.title,
           'organization', o.name
         )
    FROM public.evaluations e
    JOIN public.sessions s ON s.id = e.session_id
    JOIN public.formations f ON f.id = s.formation_id
    JOIN public.organizations o ON o.id = e.organization_id
   WHERE e.public_token = token
     AND e.is_active
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid')
     AND (e.deadline_date IS NULL OR e.deadline_date >= CURRENT_DATE);
$$;

CREATE OR REPLACE FUNCTION public.submit_public_survey(token UUID, answers JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_eval    public.evaluations;
  v_q       JSONB;
  v_answer  TEXT;
  v_clean   JSONB := '{}'::JSONB;
BEGIN
  -- The row lock serialises submissions, so the cap below cannot be raced.
  SELECT * INTO v_eval
    FROM public.evaluations e
   WHERE e.public_token = token
     AND e.is_active
     AND e.session_id IS NOT NULL
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid')
     AND (e.deadline_date IS NULL OR e.deadline_date >= CURRENT_DATE)
     FOR UPDATE;
  IF v_eval.id IS NULL THEN
    RAISE EXCEPTION 'Ce questionnaire n''est plus disponible';
  END IF;

  -- Anonymous link: never accept more answers than there are trainees.
  IF (SELECT COUNT(*) FROM public.evaluation_responses r WHERE r.evaluation_id = v_eval.id)
     >= (SELECT COUNT(*) FROM public.enrollments en
          WHERE en.session_id = v_eval.session_id
            AND (en.status IS NULL OR en.status NOT IN ('pre_inscrit', 'annule'))) THEN
    RAISE EXCEPTION 'Toutes les réponses attendues ont déjà été reçues';
  END IF;

  FOR v_q IN SELECT * FROM jsonb_array_elements(v_eval.questions) LOOP
    v_answer := NULLIF(TRIM(answers->>(v_q->>'id')), '');
    IF v_q->>'type' = 'rating' THEN
      IF v_answer IS NULL OR v_answer !~ '^[0-9]{1,2}$'
         OR v_answer::INTEGER NOT BETWEEN 1 AND COALESCE((v_q->>'scale')::INTEGER, 5) THEN
        RAISE EXCEPTION 'Merci de noter chaque affirmation';
      END IF;
      v_clean := v_clean || jsonb_build_object(v_q->>'id', v_answer::INTEGER);
    ELSIF v_answer IS NOT NULL THEN
      v_clean := v_clean || jsonb_build_object(v_q->>'id', LEFT(v_answer, 2000));
    END IF;
  END LOOP;

  INSERT INTO public.evaluation_responses (evaluation_id, respondent_type, answers, is_anonymous)
  VALUES (v_eval.id, 'beneficiaire', v_clean, TRUE);
END;
$$;

REVOKE ALL ON FUNCTION public.open_satisfaction_survey() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_public_survey(UUID) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_public_survey(UUID, JSONB) TO anon, authenticated;

-- Quality registers (ind. 31 and 32): references are unique per organisation.
CREATE UNIQUE INDEX uq_complaints_reference ON public.complaints(organization_id, reference);
CREATE UNIQUE INDEX uq_improvements_reference ON public.improvement_actions(organization_id, reference);
