-- Alertes (cahier des charges 16.1, 17.2, 17.3) : calculées ici pour la cloche, l'accueil et l'email.

CREATE TABLE public.alert_preferences (
  profile_id      UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_frequency TEXT NOT NULL DEFAULT 'jamais' CHECK (email_frequency IN ('jamais', 'quotidien', 'hebdomadaire')),
  muted           TEXT[] NOT NULL DEFAULT '{}',
  days            JSONB NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(days) = 'object'),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_updated_at_alert_preferences
  BEFORE UPDATE ON public.alert_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.alert_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alert_preferences_own"
  ON public.alert_preferences FOR ALL TO authenticated
  USING (profile_id = auth.uid() AND public.is_staff())
  WITH CHECK (profile_id = auth.uid() AND public.is_staff());

-- Un résumé par personne et par jour au plus.
CREATE TABLE public.alert_emails (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sent_for   DATE NOT NULL,
  alerts     JSONB NOT NULL,
  status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (profile_id, sent_for)
);
ALTER TABLE public.alert_emails ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.alert_emails FROM anon, authenticated;
GRANT SELECT ON public.alert_emails TO authenticated;
CREATE POLICY "alert_emails_own_select"
  ON public.alert_emails FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

-- SECURITY INVOKER : chacun ne compte que ce que RLS lui laisse lire.
-- Libellés et liens : supabase/functions/alert-digest/alerts.ts, où figurent aussi les délais par défaut.
CREATE FUNCTION public.my_alerts()
RETURNS TABLE (kind TEXT, count INT, target TEXT, days INT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
WITH p AS (
  SELECT (now() AT TIME ZONE 'Europe/Paris')::DATE AS today,
         COALESCE(a.muted, '{}') AS muted,
         COALESCE((a.days ->> 'examen')::INT, 14) AS d_examen,
         COALESCE((a.days ->> 'echeance')::INT, 7) AS d_echeance,
         COALESCE((a.days ->> 'financement_depot')::INT, 14) AS d_depot,
         COALESCE((a.days ->> 'convocation')::INT, 10) AS d_convocation,
         COALESCE((a.days ->> 'devis')::INT, 7) AS d_devis,
         COALESCE((a.days ->> 'sous_traitant')::INT, 30) AS d_sous_traitant,
         COALESCE((a.days ->> 'bpf')::INT, 60) AS d_bpf,
         COALESCE((a.days ->> 'certification')::INT, 180) AS d_certification
    FROM (SELECT 1) one
    LEFT JOIN public.alert_preferences a ON a.profile_id = auth.uid()
   WHERE public.is_staff()
),
found AS (
  SELECT 'signalement' AS kind, COUNT(*)::INT AS count, NULL::TEXT AS target, NULL::INT AS days
    FROM p JOIN public.support_cases c ON c.handled_on IS NULL

  UNION ALL
  SELECT 'examen', COUNT(*)::INT, NULL, p.d_examen
    FROM p JOIN public.exams x
      ON x.registered_on IS NULL AND x.exam_date >= p.today AND x.registration_deadline <= p.today + p.d_examen
   GROUP BY p.d_examen

  UNION ALL
  SELECT 'facture', COUNT(*)::INT, NULL, NULL
    FROM p JOIN public.invoices i
      ON i.due_date < p.today
     AND i.status IS DISTINCT FROM 'brouillon' AND i.status IS DISTINCT FROM 'payee' AND i.status IS DISTINCT FROM 'avoir'
     AND i.invoice_type IS DISTINCT FROM 'avoir'
     AND COALESCE(i.total_ttc, 0) > COALESCE(i.amount_paid, 0)

  UNION ALL
  SELECT 'echeance', COUNT(*)::INT,
         CASE WHEN COUNT(DISTINCT e.id) = 1 THEN MIN(e.id::TEXT) END, p.d_echeance
    FROM p
    JOIN public.enrollments e
      ON e.convention_signed AND e.retraction_deadline < p.today
     AND e.status IS DISTINCT FROM 'annule' AND e.status IS DISTINCT FROM 'abandonne'
    JOIN public.training_contracts c ON c.enrollment_id = e.id
    CROSS JOIN LATERAL jsonb_array_elements(c.installments) WITH ORDINALITY AS line(value, number)
   WHERE (line.value ->> 'due_on')::DATE <= p.today + p.d_echeance
     AND NOT EXISTS (SELECT 1 FROM public.invoices i
                      WHERE i.training_contract_id = c.id AND i.contract_installment = line.number)
   GROUP BY p.d_echeance

  UNION ALL
  -- Relances à J+1, J+3 et J+7 : même règle que followUps() (attendance/lib/absences.ts).
  SELECT 'absence', COUNT(*)::INT, NULL, NULL
    FROM p
    JOIN (SELECT a.enrollment_id, MIN(t.slot_date) AS first_day
            FROM public.attendances a JOIN public.session_slots t ON t.id = a.session_slot_id
           WHERE a.is_present = false AND a.absence_reason IS NULL
           GROUP BY a.enrollment_id) o ON true
    CROSS JOIN LATERAL (SELECT COUNT(*)::INT AS n FROM public.absence_reminders r
                         WHERE r.enrollment_id = o.enrollment_id AND r.sent_on >= o.first_day) done
   WHERE done.n < 3 AND o.first_day + (ARRAY[1, 3, 7])[done.n + 1] <= p.today

  UNION ALL
  SELECT 'financement_depot', COUNT(*)::INT, NULL, p.d_depot
    FROM p JOIN public.funding_dossiers f ON f.status = 'brouillon'
    LEFT JOIN public.enrollments e ON e.id = f.enrollment_id
    LEFT JOIN public.sessions s ON s.id = e.session_id
   WHERE COALESCE(f.deadline_date, s.start_date) <= p.today + p.d_depot
   GROUP BY p.d_depot

  UNION ALL
  SELECT 'convocation', COUNT(*)::INT,
         CASE WHEN COUNT(DISTINCT s.id) = 1 THEN MIN(s.id::TEXT) END, p.d_convocation
    FROM p
    JOIN public.sessions s
      ON s.status IN ('planifiee', 'confirmee') AND s.start_date BETWEEN p.today AND p.today + p.d_convocation
    JOIN public.enrollments e ON e.session_id = s.id AND e.status = 'confirme' AND e.convocation_sent IS NOT TRUE
   GROUP BY p.d_convocation

  UNION ALL
  SELECT 'reclamation', COUNT(*)::INT, NULL, NULL FROM p JOIN public.complaints c ON c.status = 'ouvert'

  UNION ALL
  SELECT 'amelioration', COUNT(*)::INT, NULL, NULL
    FROM p JOIN public.improvement_actions a ON a.status IN ('planifie', 'en_cours') AND a.due_date < p.today

  UNION ALL
  SELECT 'questionnaire', COUNT(*)::INT, v.eval_type::TEXT, NULL
    FROM p JOIN public.evaluations v
      ON v.is_active AND v.scheduled_date <= p.today
     AND v.eval_type IN ('satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur', 'evaluation_enseignements')
   WHERE NOT EXISTS (SELECT 1 FROM public.evaluation_responses r WHERE r.evaluation_id = v.id)
   GROUP BY v.eval_type

  UNION ALL
  SELECT 'liste_attente', COUNT(*)::INT, CASE WHEN COUNT(*) = 1 THEN MIN(s.id::TEXT) END, NULL
    FROM p JOIN public.sessions s ON s.status IN ('planifiee', 'confirmee')
   WHERE EXISTS (SELECT 1 FROM public.session_waitlist w WHERE w.session_id = s.id AND w.status = 'en_attente')
     AND (s.max_participants IS NULL OR s.max_participants > (
           SELECT COUNT(*) FROM public.enrollments e
            WHERE e.session_id = s.id AND e.status IS DISTINCT FROM 'annule' AND e.status IS DISTINCT FROM 'abandonne'))

  UNION ALL
  SELECT 'devis', COUNT(*)::INT, CASE WHEN COUNT(*) = 1 THEN MIN(q.id::TEXT) END, p.d_devis
    FROM p JOIN public.quotes q ON q.status = 'sent' AND q.valid_until BETWEEN p.today AND p.today + p.d_devis
   GROUP BY p.d_devis

  UNION ALL
  SELECT 'bpf', 1, (EXTRACT(YEAR FROM p.today)::INT - 1)::TEXT, p.d_bpf
    FROM p
   WHERE public.user_role() IN ('admin_of', 'gestionnaire')
     AND p.today BETWEEN make_date(EXTRACT(YEAR FROM p.today)::INT, 5, 31) - p.d_bpf
                     AND make_date(EXTRACT(YEAR FROM p.today)::INT, 6, 30)
     AND EXISTS (SELECT 1 FROM public.organizations o WHERE o.id = public.organization_id() AND btrim(COALESCE(o.nda, '')) <> '')
     AND NOT EXISTS (SELECT 1 FROM public.bpf_declarations b
                      WHERE b.year = EXTRACT(YEAR FROM p.today)::INT - 1 AND b.status IN ('submitted', 'archived'))

  UNION ALL
  SELECT 'certification', 1, o.qualiopi_valid_until::TEXT, p.d_certification
    FROM p JOIN public.organizations o ON o.id = public.organization_id()
   WHERE public.user_role() IN ('admin_of', 'gestionnaire')
     AND o.qualiopi AND o.qualiopi_valid_until <= p.today + p.d_certification

  UNION ALL
  SELECT 'sous_traitant', COUNT(*)::INT, CASE WHEN COUNT(*) = 1 THEN MIN(t.id::TEXT) END, p.d_sous_traitant
    FROM p JOIN public.subcontractors t ON t.is_active IS NOT FALSE AND t.contract_end <= p.today + p.d_sous_traitant
   GROUP BY p.d_sous_traitant

  UNION ALL
  SELECT 'cv', COUNT(*)::INT, NULL, NULL
    FROM p JOIN public.trainers t ON t.is_active IS NOT FALSE
   WHERE (t.cv_updated_at >= p.today - INTERVAL '1 year') IS NOT TRUE
     AND NOT EXISTS (SELECT 1 FROM public.documents d
                      WHERE d.trainer_id = t.id AND d.document_type = 'cv_formateur'
                        AND d.created_at >= p.today - INTERVAL '1 year')

  UNION ALL
  SELECT 'remplissage', COUNT(*)::INT, CASE WHEN COUNT(*) = 1 THEN MIN(s.id::TEXT) END, NULL
    FROM p JOIN public.sessions s ON s.status = 'en_cours' AND s.max_participants > 0
   WHERE (SELECT COUNT(*) FROM public.enrollments e
           WHERE e.session_id = s.id AND e.status IS DISTINCT FROM 'annule') * 2 < s.max_participants

  UNION ALL
  SELECT 'financement_attente', COUNT(*)::INT, NULL, NULL
    FROM p JOIN public.funding_dossiers f ON f.status IN ('depose', 'en_instruction')
)
SELECT f.kind, f.count, f.target, f.days
  FROM found f, p
 WHERE f.count > 0
   -- Un signalement ne peut pas être masqué.
   AND (f.kind = 'signalement' OR NOT f.kind = ANY (p.muted));
$$;
REVOKE ALL ON FUNCTION public.my_alerts() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_alerts() TO authenticated;

-- Prépare les résumés du jour en prenant l'identité de chaque destinataire : RLS s'applique comme à l'écran.
-- Lundi : tout ce qui attend. Autres jours ouvrés, pour un envoi quotidien : seulement s'il y a du nouveau.
CREATE FUNCTION public.prepare_alert_emails()
RETURNS INT LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  v_today  DATE := (now() AT TIME ZONE 'Europe/Paris')::DATE;
  v_person RECORD;
  v_alerts JSONB;
  v_last   JSONB;
  v_missed BOOLEAN;
  v_count  INT := 0;
BEGIN
  IF EXTRACT(ISODOW FROM v_today) > 5 THEN RETURN 0; END IF;

  FOR v_person IN
    SELECT p.id, a.email_frequency
      FROM public.alert_preferences a JOIN public.profiles p ON p.id = a.profile_id
     WHERE a.email_frequency <> 'jamais' AND p.is_active IS NOT FALSE AND p.organization_id IS NOT NULL
       AND p.role IN ('admin_of', 'gestionnaire', 'commercial')
  LOOP
    BEGIN
      PERFORM set_config('request.jwt.claims', jsonb_build_object('sub', v_person.id, 'role', 'authenticated')::TEXT, true);
      SET LOCAL ROLE authenticated;
      SELECT jsonb_agg(to_jsonb(m)) INTO v_alerts FROM public.my_alerts() m;
      RESET ROLE;
      PERFORM set_config('request.jwt.claims', '', true);
      CONTINUE WHEN v_alerts IS NULL;

      SELECT alerts INTO v_last FROM public.alert_emails
       WHERE profile_id = v_person.id AND status = 'sent' ORDER BY sent_for DESC LIMIT 1;
      -- L'envoi de cette semaine a échoué : on réessaie le lendemain.
      SELECT status <> 'sent' AND sent_for >= date_trunc('week', v_today)::DATE INTO v_missed
        FROM public.alert_emails WHERE profile_id = v_person.id ORDER BY sent_for DESC LIMIT 1;

      CONTINUE WHEN NOT (
        EXTRACT(ISODOW FROM v_today) = 1
        OR COALESCE(v_missed, false)
        OR (v_person.email_frequency = 'quotidien' AND EXISTS (
              SELECT 1 FROM jsonb_array_elements(v_alerts) n
               WHERE (n ->> 'count')::INT > COALESCE((
                 SELECT MAX((o ->> 'count')::INT) FROM jsonb_array_elements(COALESCE(v_last, '[]')) o
                  WHERE o ->> 'kind' = n ->> 'kind'
                    AND (n ->> 'kind' <> 'questionnaire' OR o ->> 'target' = n ->> 'target')), 0))));

      INSERT INTO public.alert_emails (profile_id, sent_for, alerts) VALUES (v_person.id, v_today, v_alerts)
      ON CONFLICT (profile_id, sent_for) DO NOTHING;
      IF FOUND THEN v_count := v_count + 1; END IF;
    EXCEPTION WHEN OTHERS THEN
      PERFORM set_config('request.jwt.claims', '', true);
      RAISE WARNING 'alert email not prepared for %: %', v_person.id, SQLERRM;
    END;
  END LOOP;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.prepare_alert_emails() FROM PUBLIC, anon, authenticated, service_role;

SELECT vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'alert_cron_secret');

CREATE FUNCTION public.check_alert_cron_secret(p_secret TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT decrypted_secret = p_secret FROM vault.decrypted_secrets WHERE name = 'alert_cron_secret'), false)
$$;
REVOKE ALL ON FUNCTION public.check_alert_cron_secret(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_alert_cron_secret(TEXT) TO service_role;

-- Deux tâches : l'envoi ne doit lire que des lignes déjà enregistrées.
SELECT cron.schedule('alerts-prepare', '11 5 * * 1-5', 'SELECT public.prepare_alert_emails()');
SELECT cron.schedule('alerts-send', '16 5 * * 1-5', $cron$
  SELECT net.http_post(
    url := 'https://mcyxxgjnkrmbbqshsykg.supabase.co/functions/v1/alert-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'alert_cron_secret')
    ),
    body := '{}'::jsonb
  )
  WHERE EXISTS (SELECT 1 FROM public.alert_emails WHERE status = 'pending' AND sent_for >= CURRENT_DATE);
$cron$);
