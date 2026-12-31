-- Envoi des questionnaires par email (ind. 30 et 33) : à la main ou chaque matin si l'organisme l'active.
-- Les réponses restent anonymes : on sait à qui le lien est parti, jamais qui a répondu.

ALTER TABLE public.onboarding_settings
  ADD COLUMN survey_auto_trainees  BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN survey_auto_companies BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN survey_reminder       BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE public.survey_invitations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  evaluation_id   UUID NOT NULL REFERENCES public.evaluations(id) ON DELETE CASCADE,
  beneficiary_id  UUID REFERENCES public.beneficiaries(id) ON DELETE CASCADE,
  company_id      UUID REFERENCES public.companies(id) ON DELETE CASCADE,
  to_email        TEXT NOT NULL,
  sent_at         TIMESTAMPTZ,
  reminded_at     TIMESTAMPTZ,
  failures        SMALLINT NOT NULL DEFAULT 0,
  last_error      TEXT,
  CHECK (num_nonnulls(beneficiary_id, company_id) = 1),
  UNIQUE NULLS NOT DISTINCT (evaluation_id, beneficiary_id, company_id)
);
CREATE INDEX idx_survey_invitations_org ON public.survey_invitations(organization_id);
CREATE INDEX idx_survey_invitations_beneficiary ON public.survey_invitations(beneficiary_id);
CREATE INDEX idx_survey_invitations_company ON public.survey_invitations(company_id);

ALTER TABLE public.survey_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.survey_invitations FROM anon;
REVOKE INSERT, UPDATE, DELETE ON public.survey_invitations FROM authenticated;

CREATE POLICY "survey_invitations_staff_select"
  ON public.survey_invitations FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff());

-- À qui envoyer. Une seule adresse par entreprise, qui ne répond qu'une fois :
-- le contact formation, sinon un autre contact, sinon l'adresse de l'entreprise.
CREATE FUNCTION public.survey_recipients(p_evaluation UUID)
RETURNS TABLE (
  beneficiary_id UUID, company_id UUID, first_name TEXT, name TEXT, email TEXT,
  sent_at TIMESTAMPTZ, reminded_at TIMESTAMPTZ, failures SMALLINT, last_error TEXT
)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH ev AS (
    SELECT v.id, v.eval_type, en.beneficiary_id, en.company_id
      FROM public.evaluations v
      JOIN public.enrollments en ON en.session_id = v.session_id
       AND COALESCE(en.status, 'confirme') NOT IN ('pre_inscrit', 'annule', 'abandonne')
     WHERE v.id = p_evaluation
  ), people AS (
    SELECT DISTINCT b.id AS beneficiary_id, NULL::UUID AS company_id, b.first_name::TEXT AS first_name,
           concat_ws(' ', b.first_name, b.last_name) AS name, NULLIF(btrim(b.email), '') AS email
      FROM ev JOIN public.beneficiaries b ON b.id = ev.beneficiary_id
     WHERE ev.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'evaluation_enseignements')
    UNION ALL
    SELECT DISTINCT NULL::UUID, c.id, k.first_name::TEXT, c.name::TEXT, COALESCE(k.email, NULLIF(btrim(c.email), ''))
      FROM ev JOIN public.companies c ON c.id = ev.company_id
      LEFT JOIN LATERAL (
        SELECT x.first_name, btrim(x.email) AS email FROM public.contacts x
         WHERE x.company_id = c.id AND x.is_active IS DISTINCT FROM false AND btrim(x.email) <> ''
         ORDER BY COALESCE(x.contact_type, '') ILIKE '%formation%' DESC,
                  COALESCE(x.contact_type, '') ILIKE '%factur%', x.created_at, x.id
         LIMIT 1) k ON true
     WHERE ev.eval_type = 'satisfaction_entreprise'
  )
  SELECT p.beneficiary_id, p.company_id, p.first_name, p.name, p.email,
         i.sent_at, i.reminded_at, COALESCE(i.failures, 0::SMALLINT), i.last_error
    FROM people p
    LEFT JOIN public.survey_invitations i
      ON i.evaluation_id = p_evaluation
     AND i.beneficiary_id IS NOT DISTINCT FROM p.beneficiary_id
     AND i.company_id IS NOT DISTINCT FROM p.company_id
   ORDER BY p.name;
$$;
REVOKE ALL ON FUNCTION public.survey_recipients(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.survey_recipients(UUID) TO authenticated, service_role;

-- Envois du matin. Un questionnaire ouvert depuis plus de 14 jours n'est plus envoyé seul :
-- activer l'envoi ne réveille pas les anciens. Après trois échecs, l'équipe reprend la main.
-- La relance part à tous, puisqu'on ignore qui a répondu, et seulement s'il manque des réponses.
CREATE FUNCTION public.due_survey_emails(p_limit INT)
RETURNS TABLE (evaluation_id UUID, recipient_id UUID, reminder BOOLEAN)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH v AS (
    SELECT e.id, e.created_at, e.scheduled_date, c.survey_reminder,
           (SELECT COUNT(*) FROM public.evaluation_responses r WHERE r.evaluation_id = e.id) AS responses,
           (SELECT COUNT(*) FROM public.survey_invitations i WHERE i.evaluation_id = e.id AND i.sent_at IS NOT NULL) AS invited
      FROM public.evaluations e
      JOIN public.onboarding_settings c ON c.organization_id = e.organization_id
      JOIN public.sessions s ON s.id = e.session_id AND s.status IS DISTINCT FROM 'annulee'
     WHERE e.is_active
       AND e.questions <> '[]'::JSONB
       AND e.scheduled_date BETWEEN CURRENT_DATE - 365 AND CURRENT_DATE
       AND (e.deadline_date IS NULL OR e.deadline_date >= CURRENT_DATE)
       AND CASE WHEN e.eval_type IN ('satisfaction_chaud', 'satisfaction_froid', 'evaluation_enseignements') THEN c.survey_auto_trainees
                WHEN e.eval_type = 'satisfaction_entreprise' THEN c.survey_auto_companies
                ELSE false END
  )
  SELECT v.id, COALESCE(r.beneficiary_id, r.company_id), r.sent_at IS NOT NULL
    FROM v CROSS JOIN LATERAL public.survey_recipients(v.id) r
   WHERE r.email IS NOT NULL
     AND r.failures < 3
     AND CASE WHEN r.sent_at IS NULL
              THEN GREATEST(v.scheduled_date, v.created_at::DATE) >= CURRENT_DATE - 14
              ELSE v.survey_reminder AND r.reminded_at IS NULL AND v.responses < v.invited
                   AND r.sent_at::DATE BETWEEN CURRENT_DATE - 21 AND CURRENT_DATE - 7 END
   ORDER BY 3, v.scheduled_date, v.id, 2
   LIMIT p_limit;
$$;
REVOKE ALL ON FUNCTION public.due_survey_emails(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.due_survey_emails(INT) TO service_role;

-- Un questionnaire déjà envoyé par email n'est plus « à envoyer ». Le reste de my_alerts() (056) ne change pas.
DO $do$
DECLARE
  v_old TEXT := 'WHERE NOT EXISTS (SELECT 1 FROM public.evaluation_responses r WHERE r.evaluation_id = v.id)';
  v_def TEXT := pg_get_functiondef('public.my_alerts()'::REGPROCEDURE);
BEGIN
  IF position(v_old IN v_def) = 0 THEN RAISE EXCEPTION 'my_alerts() a changé : adapter cette migration'; END IF;
  EXECUTE replace(v_def, v_old, v_old || '
     AND NOT EXISTS (SELECT 1 FROM public.survey_invitations i WHERE i.evaluation_id = v.id AND i.sent_at IS NOT NULL)');
END;
$do$;

-- Quatre passages de 50 emails, avant le calcul des alertes (5 h 11). Même secret que les dossiers d'inscription.
SELECT cron.schedule('surveys-daily', '5,20,35,50 4 * * *', $cron$
  SELECT net.http_post(
    url := 'https://mcyxxgjnkrmbbqshsykg.supabase.co/functions/v1/survey-send',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'welcome_cron_secret')
    ),
    body := '{}'::jsonb
  );
$cron$);
