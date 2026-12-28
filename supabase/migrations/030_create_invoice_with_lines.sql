-- Migration 030: create an invoice and its lines in one transaction.
-- Dependances : 002 (organization_id helper), 006 (invoices, invoice_lines)
--
-- Totals are derived from the lines (each rounded to the cent) so that the
-- invoice, its lines and the FEC export always add up.
-- SECURITY INVOKER: the existing RLS policies on both tables apply.

CREATE OR REPLACE FUNCTION public.create_invoice_with_lines(p_invoice JSONB, p_lines JSONB)
RETURNS public.invoices
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_invoice  public.invoices;
  v_total_ht NUMERIC(12,2);
  v_tva_rate NUMERIC := COALESCE((p_invoice->>'tva_rate')::NUMERIC, 0);
  v_tva      NUMERIC(12,2);
BEGIN
  IF jsonb_typeof(p_lines) IS DISTINCT FROM 'array' OR jsonb_array_length(p_lines) = 0 THEN
    RAISE EXCEPTION 'Une facture doit comporter au moins une ligne';
  END IF;

  SELECT SUM(ROUND(l.quantity * l.unit_price_ht, 2))
    INTO v_total_ht
    FROM jsonb_to_recordset(p_lines) AS l(quantity NUMERIC(8,2), unit_price_ht NUMERIC(12,2));
  v_tva := ROUND(v_total_ht * v_tva_rate / 100, 2);

  INSERT INTO public.invoices (
    organization_id, invoice_number, invoice_type, status, company_id,
    recipient_name, issue_date, due_date,
    total_ht, tva_rate, tva_amount, total_ttc,
    nda_mention, tva_mention, notes
  ) VALUES (
    public.organization_id(),
    p_invoice->>'invoice_number',
    COALESCE(p_invoice->>'invoice_type', 'facture'),
    'brouillon',
    (p_invoice->>'company_id')::UUID,
    p_invoice->>'recipient_name',
    (p_invoice->>'issue_date')::DATE,
    (p_invoice->>'due_date')::DATE,
    v_total_ht, v_tva_rate, v_tva, v_total_ht + v_tva,
    p_invoice->>'nda_mention',
    p_invoice->>'tva_mention',
    p_invoice->>'notes'
  )
  RETURNING * INTO v_invoice;

  INSERT INTO public.invoice_lines (
    invoice_id, description, quantity, unit_price_ht, total_ht, formation_id, line_order
  )
  SELECT v_invoice.id,
         l.value->>'description',
         (l.value->>'quantity')::NUMERIC(8,2),
         (l.value->>'unit_price_ht')::NUMERIC(12,2),
         ROUND((l.value->>'quantity')::NUMERIC(8,2) * (l.value->>'unit_price_ht')::NUMERIC(12,2), 2),
         (l.value->>'formation_id')::UUID,
         l.ordinality - 1
    FROM jsonb_array_elements(p_lines) WITH ORDINALITY AS l(value, ordinality);

  RETURN v_invoice;
END;
$$;

REVOKE ALL ON FUNCTION public.create_invoice_with_lines(JSONB, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_invoice_with_lines(JSONB, JSONB) TO authenticated;
