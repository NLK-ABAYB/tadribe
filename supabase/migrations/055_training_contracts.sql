-- Contrat de formation d'un particulier (code du travail, L.6353-3 à L.6353-7) et échéancier de paiement.
-- Un contrat par inscription sans entreprise. La signature reste sur l'inscription :
-- convention_signed, convention_date, contract_remote, retraction_deadline.

CREATE TABLE public.training_contracts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id     UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  enrollment_id       UUID NOT NULL UNIQUE REFERENCES public.enrollments(id) ON DELETE CASCADE,
  reference           TEXT NOT NULL,
  price_ttc           NUMERIC(12,2) NOT NULL CHECK (price_ttc > 0),
  tva_rate            NUMERIC(4,2) NOT NULL DEFAULT 0 CHECK (tva_rate >= 0),
  signed_remotely     BOOLEAN NOT NULL DEFAULT false,
  trainer_credentials TEXT NOT NULL,
  dropout_terms       TEXT NOT NULL,
  mediator            TEXT,
  installments        JSONB NOT NULL,   -- [{ "due_on": "2027-01-04", "amount": 300 }]
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, reference)
);

CREATE TRIGGER set_updated_at_training_contracts
  BEFORE UPDATE ON public.training_contracts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
CREATE TRIGGER audit_training_contracts
  AFTER INSERT OR UPDATE OR DELETE ON public.training_contracts
  FOR EACH ROW EXECUTE FUNCTION public.log_audit();

ALTER TABLE public.training_contracts ENABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.training_contracts FROM anon, authenticated;
CREATE POLICY "training_contracts_staff_select"
  ON public.training_contracts FOR SELECT TO authenticated
  USING (organization_id = public.organization_id() AND public.is_staff());

-- Une facture par échéance.
ALTER TABLE public.invoices
  ADD COLUMN training_contract_id UUID REFERENCES public.training_contracts(id) ON DELETE SET NULL,
  ADD COLUMN contract_installment SMALLINT;
CREATE UNIQUE INDEX uq_invoices_contract_installment
  ON public.invoices (training_contract_id, contract_installment);

CREATE FUNCTION public.save_training_contract(p_enrollment_id UUID, p_contract JSONB)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_org        UUID := public.organization_id();
  v_enrollment public.enrollments;
  v_id         UUID;
  v_price      NUMERIC(12,2) := (p_contract->>'price_ttc')::NUMERIC;
  v_lines      JSONB;
  v_prefix     TEXT := 'CF-' || to_char(now() AT TIME ZONE 'Europe/Paris', 'YYYY') || '-';
  v_reference  TEXT;
BEGIN
  IF (public.is_staff()) IS NOT TRUE THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  SELECT * INTO v_enrollment FROM public.enrollments
   WHERE id = p_enrollment_id AND organization_id = v_org FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Inscription introuvable'; END IF;
  IF v_enrollment.company_id IS NOT NULL THEN
    RAISE EXCEPTION 'Cette inscription dépend d’une entreprise : faites une convention';
  END IF;
  IF v_enrollment.status IN ('annule', 'abandonne') THEN RAISE EXCEPTION 'Inscription annulée'; END IF;

  SELECT id INTO v_id FROM public.training_contracts WHERE enrollment_id = p_enrollment_id;
  IF v_id IS NOT NULL THEN
    IF v_enrollment.convention_signed IS TRUE THEN
      RAISE EXCEPTION 'Contrat signé : il ne peut plus être modifié';
    END IF;
    IF EXISTS (SELECT 1 FROM public.invoices WHERE training_contract_id = v_id) THEN
      RAISE EXCEPTION 'Une échéance est déjà facturée : le contrat ne peut plus être modifié';
    END IF;
    IF EXISTS (SELECT 1 FROM public.signature_requests
                WHERE document_type = 'contrat' AND document_id = v_id AND status IN ('draft', 'pending', 'in_progress')) THEN
      RAISE EXCEPTION 'Contrat en cours de signature : annulez d’abord la demande';
    END IF;
  END IF;

  IF jsonb_typeof(p_contract->'installments') IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_contract->'installments') NOT BETWEEN 1 AND 24 THEN
    RAISE EXCEPTION 'Indiquez entre 1 et 24 échéances';
  END IF;
  SELECT jsonb_agg(jsonb_build_object('due_on', l.due_on, 'amount', l.amount) ORDER BY l.due_on)
    INTO v_lines
    FROM jsonb_to_recordset(p_contract->'installments') AS l(due_on DATE, amount NUMERIC(12,2))
   WHERE l.due_on IS NOT NULL AND l.amount > 0;
  IF v_lines IS NULL OR jsonb_array_length(v_lines) <> jsonb_array_length(p_contract->'installments') THEN
    RAISE EXCEPTION 'Chaque échéance doit avoir une date et un montant';
  END IF;
  IF ((SELECT SUM((l->>'amount')::NUMERIC) FROM jsonb_array_elements(v_lines) l) = v_price) IS NOT TRUE THEN
    RAISE EXCEPTION 'Le total des échéances doit être égal au prix';
  END IF;

  IF v_id IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext('training_contract:' || v_org));
    SELECT v_prefix || lpad((COALESCE(MAX(substring(reference FROM '\d+$')::INT), 0) + 1)::TEXT, 3, '0')
      INTO v_reference FROM public.training_contracts
     WHERE organization_id = v_org AND reference LIKE v_prefix || '%';
  END IF;

  INSERT INTO public.training_contracts AS c (
    organization_id, enrollment_id, reference, price_ttc, tva_rate, signed_remotely,
    trainer_credentials, dropout_terms, mediator, installments
  ) VALUES (
    v_org, p_enrollment_id, COALESCE(v_reference, ''), v_price, COALESCE((p_contract->>'tva_rate')::NUMERIC, 0),
    COALESCE((p_contract->>'signed_remotely')::BOOLEAN, false),
    p_contract->>'trainer_credentials', p_contract->>'dropout_terms', NULLIF(btrim(p_contract->>'mediator'), ''), v_lines
  )
  ON CONFLICT (enrollment_id) DO UPDATE SET
    price_ttc = EXCLUDED.price_ttc, tva_rate = EXCLUDED.tva_rate, signed_remotely = EXCLUDED.signed_remotely,
    trainer_credentials = EXCLUDED.trainer_credentials, dropout_terms = EXCLUDED.dropout_terms,
    mediator = EXCLUDED.mediator, installments = EXCLUDED.installments
  RETURNING c.id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.save_training_contract(UUID, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_training_contract(UUID, JSONB) TO authenticated;

-- Facture brouillon d'une échéance. Le TTC est celui du contrat : la TVA en est déduite, sans écart d'un centime.
CREATE FUNCTION public.invoice_contract_installment(p_contract_id UUID, p_number INT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_org      UUID := public.organization_id();
  v_today    DATE := (now() AT TIME ZONE 'Europe/Paris')::DATE;
  v_prefix   TEXT := 'FA-' || to_char(now() AT TIME ZONE 'Europe/Paris', 'YYYY') || '-';
  v_contract public.training_contracts;
  v_line     JSONB;
  v_ttc      NUMERIC(12,2);
  v_ht       NUMERIC(12,2);
  v_number   TEXT;
  v_id       UUID;
  r          RECORD;
BEGIN
  IF (public.is_staff()) IS NOT TRUE THEN RAISE EXCEPTION 'Accès refusé'; END IF;
  SELECT * INTO v_contract FROM public.training_contracts
   WHERE id = p_contract_id AND organization_id = v_org FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Contrat introuvable'; END IF;
  v_line := v_contract.installments->(p_number - 1);
  IF p_number < 1 OR v_line IS NULL THEN RAISE EXCEPTION 'Échéance introuvable'; END IF;

  SELECT e.status, e.convention_signed, e.retraction_deadline, e.beneficiary_id, e.session_id,
         btrim(b.first_name || ' ' || b.last_name) AS person, b.address, f.id AS formation_id, f.title,
         o.nda, o.tva_exempt
    INTO r
    FROM public.enrollments e
    JOIN public.beneficiaries b ON b.id = e.beneficiary_id
    JOIN public.sessions s ON s.id = e.session_id
    JOIN public.formations f ON f.id = s.formation_id
    JOIN public.organizations o ON o.id = e.organization_id
   WHERE e.id = v_contract.enrollment_id;
  IF r.status IN ('annule', 'abandonne') THEN RAISE EXCEPTION 'Inscription annulée'; END IF;
  IF r.convention_signed IS NOT TRUE THEN RAISE EXCEPTION 'Le contrat n’est pas encore signé'; END IF;
  IF (r.retraction_deadline < v_today) IS NOT TRUE THEN
    RAISE EXCEPTION 'Aucun paiement ne peut être demandé avant la fin du délai de rétractation';
  END IF;
  IF EXISTS (SELECT 1 FROM public.invoices WHERE training_contract_id = p_contract_id AND contract_installment = p_number) THEN
    RAISE EXCEPTION 'Cette échéance est déjà facturée';
  END IF;

  v_ttc := (v_line->>'amount')::NUMERIC;
  v_ht := ROUND(v_ttc / (1 + v_contract.tva_rate / 100), 2);
  PERFORM pg_advisory_xact_lock(hashtext('invoice_number:' || v_org));
  SELECT v_prefix || lpad((COALESCE(MAX(substring(invoice_number FROM '\d+$')::INT), 0) + 1)::TEXT, 3, '0')
    INTO v_number FROM public.invoices
   WHERE organization_id = v_org AND invoice_number ~ ('^' || v_prefix || '\d+$');

  INSERT INTO public.invoices (
    organization_id, invoice_number, invoice_type, status, beneficiary_id, session_id, recipient_name, recipient_address,
    issue_date, due_date, total_ht, tva_rate, tva_amount, total_ttc, nda_mention, tva_mention,
    training_contract_id, contract_installment
  ) VALUES (
    v_org, v_number, 'facture', 'brouillon', r.beneficiary_id, r.session_id, r.person, r.address,
    v_today, GREATEST(v_today, (v_line->>'due_on')::DATE), v_ht, v_contract.tva_rate, v_ttc - v_ht, v_ttc,
    CASE WHEN r.nda IS NOT NULL THEN 'Déclaration d''activité enregistrée sous le numéro ' || r.nda || ' auprès du préfet de région.' END,
    CASE WHEN v_contract.tva_rate = 0 AND r.tva_exempt THEN 'TVA non applicable, art. 261 du CGI (organisme de formation exonéré)' END,
    p_contract_id, p_number
  ) RETURNING id INTO v_id;

  INSERT INTO public.invoice_lines (invoice_id, description, quantity, unit_price_ht, total_ht, formation_id, line_order)
  VALUES (v_id, 'Formation « ' || r.title || ' », contrat ' || v_contract.reference || ', échéance ' || p_number
            || ' sur ' || jsonb_array_length(v_contract.installments), 1, v_ht, v_ht, r.formation_id, 0);
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.invoice_contract_installment(UUID, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.invoice_contract_installment(UUID, INT) TO authenticated;
