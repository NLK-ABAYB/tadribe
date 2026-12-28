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

const PAGE_SIZE = 1000

/**
 * Supabase silently caps each response (1000 rows by default). Reading until
 * an empty page stays correct even if the project's cap is lower.
 */
async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const all: T[] = []
  for (;;) {
    const { data, error } = await page(all.length, all.length + PAGE_SIZE - 1)
    if (error) throw error
    if (!data || data.length === 0) return all
    all.push(...data)
  }
}

const INVOICE_COLUMNS =
  'id, invoice_number, invoice_type, issue_date, total_ht, tva_amount, total_ttc, recipient_name, company_id, companies(id, name, siret)' as const

interface InvoiceRecord extends FECInvoice {
  companies: FECCompany | null
}

function toFECInvoice(r: InvoiceRecord): FECInvoice {
  return {
    id: r.id,
    invoice_number: r.invoice_number,
    invoice_type: r.invoice_type,
    issue_date: r.issue_date,
    total_ht: Number(r.total_ht),
    tva_amount: Number(r.tva_amount ?? 0),
    total_ttc: Number(r.total_ttc),
    recipient_name: r.recipient_name,
    company_id: r.company_id,
  }
}

/**
 * Fetch every row the FEC generator needs for a given period.
 *
 * Invoices are selected by issue_date (drafts excluded), payments by
 * payment_date. The two are independent: a payment brings its own invoice,
 * which may well have been issued in an earlier period.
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
      const [invoiceRows, paymentRows] = await Promise.all([
        fetchAll((from, to) =>
          supabase
            .from('invoices')
            .select(`${INVOICE_COLUMNS}, invoice_lines(description, total_ht)`)
            .eq('organization_id', orgId!)
            .gte('issue_date', start!)
            .lte('issue_date', end!)
            .neq('status', 'brouillon')
            .order('issue_date')
            .order('id')
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('payments')
            .select(`id, amount, payment_date, payment_method, reference, invoices!inner(${INVOICE_COLUMNS})`)
            .eq('organization_id', orgId!)
            .gte('payment_date', start!)
            .lte('payment_date', end!)
            .order('payment_date')
            .order('id')
            .range(from, to),
        ),
      ])

      const companies = new Map<string, FECCompany>()
      for (const { companies: company } of [...invoiceRows, ...paymentRows.map((p) => p.invoices)]) {
        if (company) companies.set(company.id, company)
      }

      return {
        invoices: invoiceRows.map(toFECInvoice),
        invoiceLines: invoiceRows.flatMap((r) =>
          r.invoice_lines.map((l) => ({
            invoice_id: r.id,
            description: l.description,
            total_ht: Number(l.total_ht),
          })),
        ),
        payments: paymentRows.map((r) => ({
          id: r.id,
          invoice: toFECInvoice(r.invoices),
          amount: Number(r.amount),
          payment_date: r.payment_date,
          payment_method: r.payment_method,
          reference: r.reference,
        })),
        companies: [...companies.values()],
      }
    },
    enabled: !!orgId && !!start && !!end && enabled,
  })
}
