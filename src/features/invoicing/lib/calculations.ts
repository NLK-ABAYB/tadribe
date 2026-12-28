export interface InvoiceLineInput {
  quantity?: number | null
  unit_price_ht?: number | null
}

function roundCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export interface InvoiceTotals {
  totalHt: number
  tvaAmount: number
  totalTtc: number
}

/**
 * Computes HT / TVA / TTC totals from a list of invoice lines and a VAT rate (in percent).
 * Null/undefined quantity or unit_price_ht are treated as 0.
 * Each line, then the VAT, is rounded to the cent, as create_invoice_with_lines does in the database.
 * A negative VAT rate is clamped to 0.
 */
export function computeInvoiceTotals(
  lines: InvoiceLineInput[] | null | undefined,
  tvaRate: number | null | undefined,
): InvoiceTotals {
  const totalHt = (lines ?? []).reduce(
    (sum, line) => roundCents(sum + roundCents((line.quantity || 0) * (line.unit_price_ht || 0))),
    0,
  )
  const safeRate = Math.max(0, tvaRate || 0)
  const tvaAmount = roundCents((totalHt * safeRate) / 100)
  const totalTtc = roundCents(totalHt + tvaAmount)
  return { totalHt, tvaAmount, totalTtc }
}

/**
 * Formats a number as French euros.
 */
export function formatEuros(value: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
  }).format(value)
}

export interface InvoiceBalance {
  invoice_type: string | null
  status: string | null
  total_ttc: number | null
  amount_paid: number | null
}

/** Amount still due by the client. Negative for a credit note, which is stored with positive amounts. */
export function amountDue(invoice: InvoiceBalance): number {
  if (invoice.status === 'brouillon' || invoice.status === 'payee') return 0
  const remaining = (invoice.total_ttc ?? 0) - (invoice.amount_paid ?? 0)
  if (invoice.invoice_type === 'avoir') return -remaining
  return invoice.status === 'avoir' ? 0 : remaining
}

/** Counts credit notes as negative. */
export function signed(invoice: { invoice_type: string | null }, amount: number | null): number {
  return invoice.invoice_type === 'avoir' ? -(amount ?? 0) : (amount ?? 0)
}
