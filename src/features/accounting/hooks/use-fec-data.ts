import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type {
  FECInvoice,
  FECInvoiceLine,
  FECPayment,
  FECCompany,
} from '../lib/fec'

export interface FECData {
  invoices: FECInvoice[]
  invoiceLines: FECInvoiceLine[]
  payments: FECPayment[]
  companies: FECCompany[]
}

/**
 * Fetch every row the FEC generator needs for a given period.
 *
 * Invoices: issue_date within [start, end], excluding drafts (status
 * 'brouillon') since un-émises invoices aren't accounting events yet.
 * Payments: payment_date within [start, end]. All companies referenced
 * by either set are hydrated so the FEC exports correct CompAux names.
 */
export function useFECData(
  orgId: string | null | undefined,
  start: string | null,
  end: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: ['fec-data', orgId, start, end],
    queryFn: async (): Promise<FECData> => {
      const [invRes, payRes] = await Promise.all([
        supabase
          .from('invoices')
          .select('id, invoice_number, issue_date, total_ht, tva_amount, total_ttc, recipient_name, company_id, status')
          .eq('organization_id', orgId!)
          .gte('issue_date', start!)
          .lte('issue_date', end!)
          .neq('status', 'brouillon'),
        supabase
          .from('payments')
          .select('id, invoice_id, amount, payment_date, payment_method, reference')
          .eq('organization_id', orgId!)
          .gte('payment_date', start!)
          .lte('payment_date', end!),
      ])

      if (invRes.error) throw invRes.error
      if (payRes.error) throw payRes.error

      const invoices: FECInvoice[] = (invRes.data ?? []).map((r) => ({
        id: r.id,
        invoice_number: r.invoice_number,
        issue_date: r.issue_date,
        total_ht: Number(r.total_ht ?? 0),
        tva_amount: r.tva_amount == null ? 0 : Number(r.tva_amount),
        total_ttc: Number(r.total_ttc ?? 0),
        recipient_name: r.recipient_name ?? '',
        company_id: r.company_id,
      }))

      // Pull lines only for the invoices in range — one query, scoped by IN.
      const invoiceIds = invoices.map((i) => i.id)
      let invoiceLines: FECInvoiceLine[] = []
      if (invoiceIds.length > 0) {
        const linesRes = await supabase
          .from('invoice_lines')
          .select('invoice_id, description, total_ht')
          .in('invoice_id', invoiceIds)
        if (linesRes.error) throw linesRes.error
        invoiceLines = (linesRes.data ?? []).map((r) => ({
          invoice_id: r.invoice_id,
          description: r.description ?? '',
          total_ht: Number(r.total_ht ?? 0),
        }))
      }

      // Ditto for companies.
      const companyIds = [...new Set(invoices.map((i) => i.company_id).filter((x): x is string => !!x))]
      let companies: FECCompany[] = []
      if (companyIds.length > 0) {
        const coRes = await supabase
          .from('companies')
          .select('id, name, siret')
          .in('id', companyIds)
        if (coRes.error) throw coRes.error
        companies = (coRes.data ?? []).map((r) => ({
          id: r.id,
          name: r.name ?? '',
          siret: r.siret,
        }))
      }

      const payments: FECPayment[] = (payRes.data ?? []).map((r) => ({
        id: r.id,
        invoice_id: r.invoice_id,
        amount: Number(r.amount ?? 0),
        payment_date: r.payment_date,
        payment_method: r.payment_method,
        reference: r.reference,
      }))

      return { invoices, invoiceLines, payments, companies }
    },
    enabled: !!orgId && !!start && !!end && enabled,
  })
}
