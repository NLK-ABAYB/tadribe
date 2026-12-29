-- Migration 043: company and funder surveys (ind. 30), trainer questions (ind. 21).
-- Dependances : 033 et 037 (satisfaction), 042 (eval_type)

-- "topic": "formateur" marks the questions that rate the trainer.
CREATE OR REPLACE FUNCTION public.fill_default_questions()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.questions <> '[]'::JSONB THEN
    RETURN NEW;
  END IF;
  NEW.questions := CASE NEW.eval_type
    WHEN 'satisfaction_chaud' THEN '[
      {"id":"q1","text":"Les objectifs annoncés ont été atteints","type":"rating","scale":5},
      {"id":"q2","text":"Le contenu correspond à mes attentes","type":"rating","scale":5},
      {"id":"q3","text":"Le formateur maîtrise son sujet","type":"rating","scale":5,"topic":"formateur"},
      {"id":"q4","text":"La pédagogie du formateur m''a aidé à apprendre","type":"rating","scale":5,"topic":"formateur"},
      {"id":"q5","text":"Le formateur était à l''écoute du groupe","type":"rating","scale":5,"topic":"formateur"},
      {"id":"q6","text":"Les supports et exercices sont utiles","type":"rating","scale":5},
      {"id":"q7","text":"L''organisation et l''accueil étaient satisfaisants","type":"rating","scale":5},
      {"id":"q8","text":"Je recommanderais cette formation","type":"rating","scale":5},
      {"id":"q9","text":"Que pourrions-nous améliorer ?","type":"text"}
    ]'::JSONB
    WHEN 'satisfaction_froid' THEN '[
      {"id":"q1","text":"J''utilise dans mon travail ce que j''ai appris","type":"rating","scale":5},
      {"id":"q2","text":"La formation a amélioré ma façon de travailler","type":"rating","scale":5},
      {"id":"q3","text":"Avec le recul, je recommanderais cette formation","type":"rating","scale":5},
      {"id":"q4","text":"Qu''est-ce qui vous a manqué pour appliquer vos acquis ?","type":"text"}
    ]'::JSONB
    WHEN 'satisfaction_entreprise' THEN '[
      {"id":"q1","text":"Votre besoin a été bien compris avant la formation","type":"rating","scale":5},
      {"id":"q2","text":"La formation répond au besoin de votre entreprise","type":"rating","scale":5},
      {"id":"q3","text":"Vos collaborateurs appliquent ce qu''ils ont appris","type":"rating","scale":5},
      {"id":"q4","text":"L''organisation et le suivi administratif étaient satisfaisants","type":"rating","scale":5},
      {"id":"q5","text":"Vous nous confieriez une autre formation","type":"rating","scale":5},
      {"id":"q6","text":"Que pourrions-nous améliorer ?","type":"text"}
    ]'::JSONB
    WHEN 'satisfaction_financeur' THEN '[
      {"id":"q1","text":"Les dossiers transmis étaient complets","type":"rating","scale":5},
      {"id":"q2","text":"Les délais ont été respectés","type":"rating","scale":5},
      {"id":"q3","text":"Nos réponses à vos demandes étaient claires et rapides","type":"rating","scale":5},
      {"id":"q4","text":"Les justificatifs de réalisation étaient conformes","type":"rating","scale":5},
      {"id":"q5","text":"Que pourrions-nous améliorer ?","type":"text"}
    ]'::JSONB
    ELSE NEW.questions
  END;
  RETURN NEW;
END;
$$;

-- How many companies or outside funders took part in a session.
CREATE OR REPLACE FUNCTION public.session_stakeholders(p_session UUID, p_type public.eval_type)
RETURNS BIGINT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT CASE p_type
    WHEN 'satisfaction_entreprise' THEN (
      SELECT COUNT(DISTINCT en.company_id) FROM public.enrollments en
       WHERE en.session_id = p_session
         AND (en.status IS NULL OR en.status NOT IN ('pre_inscrit', 'annule')))
    WHEN 'satisfaction_financeur' THEN (
      SELECT COUNT(*) FROM public.funding_dossiers fd
        LEFT JOIN public.enrollments en ON en.id = fd.enrollment_id
       WHERE COALESCE(fd.session_id, en.session_id) = p_session
         AND fd.funding_type NOT IN ('plan_entreprise', 'autofinancement')
         AND fd.status IN ('accorde', 'realise', 'paye'))
    ELSE (
      SELECT COUNT(*) FROM public.enrollments en
       WHERE en.session_id = p_session
         AND (en.status IS NULL OR en.status NOT IN ('pre_inscrit', 'annule')))
  END;
$$;
REVOKE ALL ON FUNCTION public.session_stakeholders(UUID, public.eval_type) FROM PUBLIC, anon, authenticated;

-- Closing a session opens the trainees' surveys, plus one for companies and one for funders if any.
CREATE OR REPLACE FUNCTION public.open_satisfaction_survey()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.evaluations (organization_id, session_id, formation_id, eval_type, title, scheduled_date)
  SELECT NEW.organization_id, NEW.id, NEW.formation_id, v.eval_type, v.prefix || f.title, v.scheduled_date
    FROM public.formations f
   CROSS JOIN (VALUES
     ('satisfaction_chaud'::public.eval_type, 'Satisfaction : ', NEW.end_date),
     ('satisfaction_froid'::public.eval_type, 'Satisfaction à froid : ', (NEW.end_date + INTERVAL '3 months')::DATE),
     ('satisfaction_entreprise'::public.eval_type, 'Avis des entreprises : ', (NEW.end_date + INTERVAL '1 month')::DATE),
     ('satisfaction_financeur'::public.eval_type, 'Avis des financeurs : ', (NEW.end_date + INTERVAL '1 month')::DATE)
   ) AS v(eval_type, prefix, scheduled_date)
   WHERE f.id = NEW.formation_id
     AND (v.eval_type IN ('satisfaction_chaud', 'satisfaction_froid')
          OR public.session_stakeholders(NEW.id, v.eval_type) > 0)
     AND NOT EXISTS (
       SELECT 1 FROM public.evaluations e
        WHERE e.session_id = NEW.id AND e.eval_type = v.eval_type
     );
  RETURN NEW;
END;
$$;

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
           'eval_type', e.eval_type,
           'formation', f.title,
           'organization', o.name
         )
    FROM public.evaluations e
    JOIN public.sessions s ON s.id = e.session_id
    JOIN public.formations f ON f.id = s.formation_id
    JOIN public.organizations o ON o.id = e.organization_id
   WHERE e.public_token = token
     AND e.is_active
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur')
     AND (e.deadline_date IS NULL OR e.deadline_date >= CURRENT_DATE);
$$;

-- Companies and funders may sign their answer with answers.respondent_name; trainees never do.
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
  v_name    TEXT;
  v_clean   JSONB := '{}'::JSONB;
BEGIN
  -- The row lock serialises submissions, so the cap below cannot be raced.
  SELECT * INTO v_eval
    FROM public.evaluations e
   WHERE e.public_token = token
     AND e.is_active
     AND e.session_id IS NOT NULL
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur')
     AND (e.deadline_date IS NULL OR e.deadline_date >= CURRENT_DATE)
     FOR UPDATE;
  IF v_eval.id IS NULL THEN
    RAISE EXCEPTION 'Ce questionnaire n''est plus disponible';
  END IF;

  -- Public link: never accept more answers than there are people to ask.
  -- A survey created by hand may target a company or funder not recorded on the session.
  IF (SELECT COUNT(*) FROM public.evaluation_responses r WHERE r.evaluation_id = v_eval.id)
     >= GREATEST(
          public.session_stakeholders(v_eval.session_id, v_eval.eval_type),
          CASE WHEN v_eval.eval_type IN ('satisfaction_entreprise', 'satisfaction_financeur') THEN 1 ELSE 0 END
        ) THEN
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

  IF v_eval.eval_type IN ('satisfaction_entreprise', 'satisfaction_financeur') THEN
    v_name := LEFT(NULLIF(TRIM(answers->>'respondent_name'), ''), 200);
  END IF;

  INSERT INTO public.evaluation_responses (evaluation_id, respondent_type, respondent_name, answers, is_anonymous)
  VALUES (
    v_eval.id,
    CASE v_eval.eval_type
      WHEN 'satisfaction_entreprise' THEN 'entreprise'
      WHEN 'satisfaction_financeur' THEN 'financeur'
      ELSE 'beneficiaire'
    END,
    v_name, v_clean, v_name IS NULL
  );
END;
$$;

-- Only the team sees the company and funder surveys, whose link must not circulate.
ALTER POLICY "evaluations_select_org" ON public.evaluations
  USING (
    organization_id = public.organization_id()
    AND (public.is_staff() OR eval_type NOT IN ('satisfaction_entreprise', 'satisfaction_financeur'))
  );

-- Trainers and companies answer through the public link only: a trainer must not be able
-- to add ratings to the survey that evaluates them.
ALTER POLICY "eval_resp_formateur_insert" ON public.evaluation_responses WITH CHECK (FALSE);
ALTER POLICY "eval_resp_entreprise_insert" ON public.evaluation_responses WITH CHECK (FALSE);

-- Surveys already created: mark the questions about the trainer.
UPDATE public.evaluations e
   SET questions = (
     SELECT jsonb_agg(CASE WHEN q->>'type' = 'rating' AND q->>'text' ILIKE '%formateur%'
                           THEN q || '{"topic":"formateur"}'::JSONB ELSE q END ORDER BY n)
       FROM jsonb_array_elements(e.questions) WITH ORDINALITY AS t(q, n))
 WHERE e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid')
   AND jsonb_typeof(e.questions) = 'array'
   AND e.questions::TEXT ILIKE '%formateur%';
