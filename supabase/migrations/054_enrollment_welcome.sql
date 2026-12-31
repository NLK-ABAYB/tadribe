-- Dossier d'inscription (ind. 9) : un lien personnel par inscription donne la convocation,
-- le livret d'accueil et le règlement intérieur, que la personne accepte en ligne.

CREATE TABLE public.onboarding_settings (
  organization_id     UUID PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  booklet_document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  rules_document_id   UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  auto_send           BOOLEAN NOT NULL DEFAULT false,
  days_before         SMALLINT NOT NULL DEFAULT 15 CHECK (days_before BETWEEN 1 AND 60),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER set_updated_at_onboarding_settings
  BEFORE UPDATE ON public.onboarding_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.onboarding_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "onboarding_settings_staff_select"
  ON public.onboarding_settings FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff());
CREATE POLICY "onboarding_settings_manager_insert"
  ON public.onboarding_settings FOR INSERT TO authenticated
  WITH CHECK (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'));
CREATE POLICY "onboarding_settings_manager_update"
  ON public.onboarding_settings FOR UPDATE TO authenticated
  USING (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'))
  WITH CHECK (organization_id = public.organization_id() AND public.user_role() IN ('admin_of', 'gestionnaire'));

-- Ces deux documents deviennent lisibles par tous les inscrits : jamais la pièce d'une personne.
CREATE FUNCTION public.check_onboarding_documents()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM (VALUES (NEW.booklet_document_id, 'livret_accueil'), (NEW.rules_document_id, 'reglement_interieur')) AS x(id, kind)
     WHERE x.id IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.documents d
        WHERE d.id = x.id AND d.organization_id = NEW.organization_id AND d.document_type::TEXT = x.kind
          AND num_nonnulls(d.beneficiary_id, d.enrollment_id, d.session_id, d.company_id, d.trainer_id,
                           d.funding_dossier_id, d.invoice_id, d.subcontractor_id, d.partnership_id) = 0)
  ) THEN
    RAISE EXCEPTION 'Choisissez un document général de votre organisme, du bon type';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_onboarding_documents() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER check_onboarding_documents
  BEFORE INSERT OR UPDATE ON public.onboarding_settings
  FOR EACH ROW EXECUTE FUNCTION public.check_onboarding_documents();

CREATE FUNCTION public.onboarding_document_ids()
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT x.id FROM public.onboarding_settings s, LATERAL (VALUES (s.booklet_document_id), (s.rules_document_id)) AS x(id)
   WHERE s.organization_id = public.organization_id() AND x.id IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.onboarding_document_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.onboarding_document_ids() TO authenticated;

CREATE POLICY "documents_onboarding_select"
  ON public.documents FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND id IN (SELECT public.onboarding_document_ids()));

-- Le lien personnel et la preuve d'acceptation. Table à part : le formateur et l'entreprise lisent
-- les inscriptions et pourraient sinon accepter le règlement à la place du stagiaire.
CREATE TABLE public.enrollment_welcomes (
  enrollment_id       UUID PRIMARY KEY REFERENCES public.enrollments(id) ON DELETE CASCADE,
  organization_id     UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  token               UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  sent_at             TIMESTAMPTZ,
  viewed_at           TIMESTAMPTZ,
  rules_accepted_at   TIMESTAMPTZ,
  rules_accepted_name TEXT,
  rules_document_id   UUID REFERENCES public.documents(id) ON DELETE SET NULL,
  rules_title         TEXT
);
CREATE INDEX idx_enrollment_welcomes_org ON public.enrollment_welcomes(organization_id);

ALTER TABLE public.enrollment_welcomes ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON public.enrollment_welcomes FROM anon, authenticated;

CREATE POLICY "enrollment_welcomes_staff_select"
  ON public.enrollment_welcomes FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff());
CREATE POLICY "enrollment_welcomes_learner_select"
  ON public.enrollment_welcomes FOR SELECT TO authenticated
  USING (
    organization_id = public.organization_id()
    AND public.user_role() IN ('apprenant', 'apprenti')
    AND enrollment_id IN (
      SELECT e.id FROM public.enrollments e
       WHERE e.beneficiary_id IN (SELECT public.apprenant_beneficiary_ids()))
  );

CREATE FUNCTION public.create_enrollment_welcome()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.enrollment_welcomes (enrollment_id, organization_id) VALUES (NEW.id, NEW.organization_id);
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.create_enrollment_welcome() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER create_enrollment_welcome
  AFTER INSERT ON public.enrollments
  FOR EACH ROW EXECUTE FUNCTION public.create_enrollment_welcome();

INSERT INTO public.enrollment_welcomes (enrollment_id, organization_id)
SELECT id, organization_id FROM public.enrollments;

-- Lien valable jusqu'à trois mois après la session, sauf inscription ou session annulée.
CREATE FUNCTION public.open_welcome(p_token UUID)
RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT w.enrollment_id
    FROM public.enrollment_welcomes w
    JOIN public.enrollments e ON e.id = w.enrollment_id
    JOIN public.sessions s ON s.id = e.session_id
   WHERE w.token = p_token
     AND COALESCE(e.status, 'pre_inscrit') NOT IN ('annule', 'abandonne')
     AND s.status IS DISTINCT FROM 'annulee'
     AND s.end_date >= CURRENT_DATE - 90;
$$;
REVOKE ALL ON FUNCTION public.open_welcome(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_welcome(UUID) TO service_role;

CREATE FUNCTION public.get_enrollment_welcome(p_token UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id UUID := public.open_welcome(p_token);
BEGIN
  IF v_id IS NULL THEN RETURN NULL; END IF;
  UPDATE public.enrollment_welcomes SET viewed_at = now() WHERE enrollment_id = v_id AND viewed_at IS NULL;

  RETURN (
    SELECT jsonb_build_object(
      'beneficiary', jsonb_build_object('first_name', b.first_name, 'last_name', b.last_name),
      'organization', jsonb_build_object(
        'name', o.name, 'siret', o.siret, 'nda', o.nda, 'email', o.email, 'phone', o.phone, 'website', o.website,
        'address', o.address, 'logo_url', o.logo_url, 'tva_exempt', o.tva_exempt,
        'legal_mentions', o.settings ->> 'legal_mentions'),
      'formation', jsonb_build_object(
        'title', f.title, 'objectives', f.objectives, 'prerequisites', f.prerequisites,
        'duration_hours', f.duration_hours, 'accessibility', f.accessibility),
      'session', jsonb_build_object(
        'code', s.code, 'start_date', s.start_date, 'end_date', s.end_date,
        'is_remote', s.is_remote, 'remote_url', s.remote_url),
      'location', CASE WHEN l.id IS NULL THEN NULL ELSE jsonb_build_object('name', l.name, 'address', l.address) END,
      'trainer', CASE WHEN t.id IS NULL THEN NULL ELSE jsonb_build_object('first_name', t.first_name, 'last_name', t.last_name) END,
      'slots', COALESCE((
        SELECT jsonb_agg(jsonb_build_object('slot_date', x.slot_date, 'start_time', x.start_time, 'end_time', x.end_time)
                         ORDER BY x.slot_date, x.start_time)
          FROM public.session_slots x WHERE x.session_id = s.id), '[]'::JSONB),
      'disability_contact', (
        SELECT jsonb_build_object('name', concat_ws(' ', p.first_name, p.last_name), 'email', p.email, 'phone', p.phone)
          FROM public.profiles p
         WHERE p.organization_id = o.id AND p.is_referent_handicap AND p.is_active IS DISTINCT FROM false LIMIT 1),
      'has_booklet', c.booklet_document_id IS NOT NULL,
      'has_rules', c.rules_document_id IS NOT NULL,
      'rules_accepted_at', w.rules_accepted_at)
      FROM public.enrollment_welcomes w
      JOIN public.enrollments e ON e.id = w.enrollment_id
      JOIN public.beneficiaries b ON b.id = e.beneficiary_id
      JOIN public.sessions s ON s.id = e.session_id
      JOIN public.formations f ON f.id = s.formation_id
      JOIN public.organizations o ON o.id = e.organization_id
      LEFT JOIN public.locations l ON l.id = s.location_id
      LEFT JOIN public.trainers t ON t.id = s.trainer_id
      LEFT JOIN public.onboarding_settings c ON c.organization_id = o.id
     WHERE w.enrollment_id = v_id);
END;
$$;
REVOKE ALL ON FUNCTION public.get_enrollment_welcome(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_enrollment_welcome(UUID) TO anon, authenticated;

-- La première acceptation compte et n'est jamais remplacée.
CREATE FUNCTION public.accept_internal_rules(p_token UUID, p_name TEXT)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id    UUID := public.open_welcome(p_token);
  v_name  TEXT := btrim(regexp_replace(COALESCE(p_name, ''), '\s+', ' ', 'g'));
  v_rules public.documents;
BEGIN
  IF v_id IS NULL THEN RAISE EXCEPTION 'Ce lien n''est plus valable'; END IF;
  IF (length(v_name) BETWEEN 2 AND 120) IS NOT TRUE THEN RAISE EXCEPTION 'Indiquez votre prénom et votre nom'; END IF;

  SELECT d.* INTO v_rules
    FROM public.enrollment_welcomes w
    JOIN public.onboarding_settings c ON c.organization_id = w.organization_id
    JOIN public.documents d ON d.id = c.rules_document_id
   WHERE w.enrollment_id = v_id;
  IF v_rules.id IS NULL THEN RAISE EXCEPTION 'Le règlement intérieur n''est pas encore disponible'; END IF;

  UPDATE public.enrollment_welcomes
     SET rules_accepted_at = now(), rules_accepted_name = v_name,
         rules_document_id = v_rules.id, rules_title = v_rules.title
   WHERE enrollment_id = v_id AND rules_accepted_at IS NULL;
  IF FOUND THEN
    UPDATE public.enrollments SET rules_acknowledged = true WHERE id = v_id;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.accept_internal_rules(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_internal_rules(UUID, TEXT) TO anon, authenticated;

-- Appelées par la fonction enrollment-welcome seulement.
CREATE FUNCTION public.welcome_document(p_token UUID, p_kind TEXT)
RETURNS TABLE (title TEXT, file_url TEXT) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT d.title, d.file_url
    FROM public.enrollment_welcomes w
    JOIN public.onboarding_settings c ON c.organization_id = w.organization_id
    JOIN public.documents d ON d.id = CASE p_kind WHEN 'booklet' THEN c.booklet_document_id WHEN 'rules' THEN c.rules_document_id END
   WHERE w.enrollment_id = public.open_welcome(p_token);
$$;
REVOKE ALL ON FUNCTION public.welcome_document(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.welcome_document(UUID, TEXT) TO service_role;

-- Inscriptions confirmées à convoquer. Après trois échecs, la personne reste à traiter à la main.
CREATE FUNCTION public.due_welcomes(p_limit INT)
RETURNS SETOF UUID LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id
    FROM public.enrollments e
    JOIN public.sessions s ON s.id = e.session_id
    JOIN public.beneficiaries b ON b.id = e.beneficiary_id
    JOIN public.onboarding_settings c ON c.organization_id = e.organization_id
   WHERE c.auto_send
     AND e.status = 'confirme'
     AND e.convocation_sent IS NOT TRUE
     AND s.status IN ('planifiee', 'confirmee')
     AND s.start_date BETWEEN CURRENT_DATE AND CURRENT_DATE + c.days_before
     AND btrim(COALESCE(b.email, '')) <> ''
     AND (SELECT COUNT(*) FROM public.document_emails m
           WHERE m.document_type = 'convocation' AND m.document_id = e.id AND m.status = 'failed') < 3
   ORDER BY s.start_date, e.id
   LIMIT p_limit;
$$;
REVOKE ALL ON FUNCTION public.due_welcomes(INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.due_welcomes(INT) TO service_role;

-- Rétractation des particuliers : retraction_deadline se calcule d'après convention_date.
ALTER TABLE public.enrollments
  ADD COLUMN contract_remote BOOLEAN,
  ADD COLUMN withdrawn_on DATE;

-- Envoi de chaque matin.
SELECT vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'welcome_cron_secret');

CREATE FUNCTION public.check_welcome_cron_secret(p_secret TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT decrypted_secret = p_secret FROM vault.decrypted_secrets WHERE name = 'welcome_cron_secret'), false)
$$;
REVOKE ALL ON FUNCTION public.check_welcome_cron_secret(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_welcome_cron_secret(TEXT) TO service_role;

SELECT cron.schedule('welcome-daily', '37 5 * * *', $cron$
  SELECT net.http_post(
    url := 'https://mcyxxgjnkrmbbqshsykg.supabase.co/functions/v1/enrollment-welcome',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'welcome_cron_secret')
    ),
    body := '{}'::jsonb
  );
$cron$);
