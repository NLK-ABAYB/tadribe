-- Migration 053: evaluation of teaching (ind. 33) and partners (ind. 28).
-- Dependances : 043 (enquetes), 052 (eval_type)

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
    WHEN 'evaluation_enseignements' THEN '[
      {"id":"q1","text":"Les cours correspondent au programme annoncé","type":"rating","scale":5},
      {"id":"q2","text":"Le niveau des cours me convient","type":"rating","scale":5},
      {"id":"q3","text":"Les explications sont claires","type":"rating","scale":5},
      {"id":"q4","text":"Les exercices et les travaux pratiques m''aident à progresser","type":"rating","scale":5},
      {"id":"q5","text":"Les supports de cours sont utiles et à jour","type":"rating","scale":5},
      {"id":"q6","text":"Ce que j''apprends au centre me sert en entreprise","type":"rating","scale":5},
      {"id":"q7","text":"Quel cours faudrait-il améliorer, et comment ?","type":"text"}
    ]'::JSONB
    ELSE NEW.questions
  END;
  RETURN NEW;
END;
$$;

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
     ('satisfaction_financeur'::public.eval_type, 'Avis des financeurs : ', (NEW.end_date + INTERVAL '1 month')::DATE),
     ('evaluation_enseignements'::public.eval_type, 'Évaluation des enseignements : ', NEW.end_date)
   ) AS v(eval_type, prefix, scheduled_date)
   WHERE f.id = NEW.formation_id
     AND (v.eval_type IN ('satisfaction_chaud', 'satisfaction_froid')
          OR (v.eval_type = 'evaluation_enseignements' AND f.category = 'cfa')
          OR (v.eval_type IN ('satisfaction_entreprise', 'satisfaction_financeur')
              AND public.session_stakeholders(NEW.id, v.eval_type) > 0))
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
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur', 'evaluation_enseignements')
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
  v_name    TEXT;
  v_clean   JSONB := '{}'::JSONB;
BEGIN
  -- The row lock serialises submissions, so the cap below cannot be raced.
  SELECT * INTO v_eval
    FROM public.evaluations e
   WHERE e.public_token = token
     AND e.is_active
     AND e.session_id IS NOT NULL
     AND e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur', 'evaluation_enseignements')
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

-- The link stays out of reach of trainers and companies, who do not answer this survey.
ALTER POLICY "evaluations_select_org" ON public.evaluations
  USING (
    organization_id = public.organization_id()
    AND (
      public.is_staff()
      OR eval_type NOT IN ('satisfaction_entreprise', 'satisfaction_financeur', 'evaluation_enseignements')
      OR (eval_type = 'evaluation_enseignements' AND public.user_role() IN ('apprenant', 'apprenti'))
    )
  );

-- What the team told the trainers about the results. Trainers read this summary, not the answers.
CREATE TABLE public.teaching_reviews (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  evaluation_id   UUID NOT NULL UNIQUE REFERENCES public.evaluations(id) ON DELETE CASCADE,
  session_id      UUID NOT NULL REFERENCES public.sessions(id) ON DELETE CASCADE,
  shared_on       DATE NOT NULL,
  participants    TEXT NOT NULL CHECK (btrim(participants) <> ''),
  summary         TEXT NOT NULL CHECK (btrim(summary) <> ''),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_teaching_reviews_session ON public.teaching_reviews(session_id);
CREATE INDEX idx_teaching_reviews_org ON public.teaching_reviews(organization_id);
ALTER TABLE public.teaching_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY teaching_reviews_staff ON public.teaching_reviews FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (
      SELECT 1 FROM public.evaluations e
       WHERE e.id = evaluation_id AND e.session_id = teaching_reviews.session_id
         AND e.organization_id = public.organization_id() AND e.eval_type = 'evaluation_enseignements')
  );
CREATE POLICY teaching_reviews_formateur ON public.teaching_reviews FOR SELECT
  USING (
    organization_id = public.organization_id() AND public.user_role() = 'formateur'
    AND session_id IN (SELECT public.formateur_session_ids())
  );

CREATE TABLE public.partnerships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  company_id      UUID REFERENCES public.companies(id) ON DELETE SET NULL,
  name            TEXT NOT NULL CHECK (btrim(name) <> ''),
  kind            TEXT NOT NULL CHECK (kind IN ('entreprise', 'branche', 'emploi', 'enseignement', 'collectivite', 'autre')),
  contributions   TEXT[] NOT NULL DEFAULT '{}'
    CHECK (contributions <@ ARRAY['accueil', 'conception', 'jury', 'intervention', 'insertion']),
  signed_on       DATE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_partnerships_org ON public.partnerships(organization_id);
CREATE UNIQUE INDEX uq_partnerships_company ON public.partnerships(company_id) WHERE company_id IS NOT NULL;
ALTER TABLE public.partnerships ENABLE ROW LEVEL SECURITY;
CREATE POLICY partnerships_staff ON public.partnerships FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND (company_id IS NULL OR EXISTS (
      SELECT 1 FROM public.companies c WHERE c.id = company_id AND c.organization_id = public.organization_id()))
  );

CREATE TABLE public.partner_exchanges (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  partnership_id  UUID NOT NULL REFERENCES public.partnerships(id) ON DELETE CASCADE,
  held_on         DATE NOT NULL,
  kind            TEXT NOT NULL CHECK (kind IN ('comite', 'reunion', 'visite', 'echange')),
  summary         TEXT NOT NULL CHECK (btrim(summary) <> ''),
  outcome         TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_partner_exchanges_partnership ON public.partner_exchanges(partnership_id, held_on);
CREATE INDEX idx_partner_exchanges_org ON public.partner_exchanges(organization_id, held_on);
ALTER TABLE public.partner_exchanges ENABLE ROW LEVEL SECURITY;
CREATE POLICY partner_exchanges_staff ON public.partner_exchanges FOR ALL
  USING (organization_id = public.organization_id() AND public.is_staff())
  WITH CHECK (
    organization_id = public.organization_id() AND public.is_staff()
    AND EXISTS (SELECT 1 FROM public.partnerships p WHERE p.id = partnership_id AND p.organization_id = public.organization_id())
  );

ALTER TABLE public.documents ADD COLUMN partnership_id UUID REFERENCES public.partnerships(id) ON DELETE SET NULL;
CREATE INDEX idx_documents_partnership ON public.documents(partnership_id) WHERE partnership_id IS NOT NULL;

REVOKE ALL ON public.teaching_reviews, public.partnerships, public.partner_exchanges FROM anon;
