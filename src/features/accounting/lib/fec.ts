/**
 * FEC (Fichier des Écritures Comptables) generator.
 *
 * Defined by article A47 A-1 du Livre des procédures fiscales — 18 fixed
 * columns, pipe-delimited (|), one header row. Encoded as ISO-8859-15 or
 * UTF-8; we use UTF-8 with the BCM-recommended pipe separator.
 *
 * This module builds the rows from the CRM's Supabase data:
 *   - Journal VE (ventes) : one accounting entry per invoice, three lines
 *     (debit client 411, credit revenue 706, credit VAT 44571 if non-zero).
 *   - Journal BQ (banque) : one accounting entry per payment, two lines
 *     (debit bank 512, credit client 411).
 * Credit notes ("avoirs") are stored with positive amounts, so both of their
 * entries are posted the other way round.
 *
 * All amounts are stringified in FEC's expected format: French decimal
 * separator (comma), no thousands separator, exactly 2 decimal places.
 *
 * Pure function — every input is explicit. No Supabase dep. Easy to unit
 * test on fixtures.
 */

export interface FECInvoice {
  id: string
  invoice_number: string
  invoice_type: string | null
  issue_date: string // YYYY-MM-DD
  total_ht: number
  tva_amount: number | null
  total_ttc: number
  recipient_name: string
  company_id: string | null
}

export interface FECInvoiceLine {
  invoice_id: string
  description: string
  total_ht: number
}

export interface FECPayment {
  id: string
  /** Carried by the payment itself: it may have been issued outside the exported period. */
  invoice: FECInvoice
  amount: number
  payment_date: string
  payment_method: string | null
  reference: string | null
}

export interface FECCompany {
  id: string
  name: string
  siret: string | null
}

export interface FECOrgInfo {
  name: string
  siret: string | null
}

export interface BuildFECInput {
  invoices: FECInvoice[]
  invoiceLines: FECInvoiceLine[]
  payments: FECPayment[]
  companies: FECCompany[]
  organization: FECOrgInfo
  period: { start: string; end: string } // ISO dates YYYY-MM-DD
}

export interface FECRow {
  JournalCode: string
  JournalLib: string
  EcritureNum: string
  EcritureDate: string // YYYYMMDD
  CompteNum: string
  CompteLib: string
  CompAuxNum: string
  CompAuxLib: string
  PieceRef: string
  PieceDate: string // YYYYMMDD
  EcritureLib: string
  Debit: string
  Credit: string
  EcritureLet: string
  DateLet: string
  ValidDate: string
  Montantdevise: string
  Idevise: string
}

const FEC_HEADER: (keyof FECRow)[] = [
  'JournalCode',
  'JournalLib',
  'EcritureNum',
  'EcritureDate',
  'CompteNum',
  'CompteLib',
  'CompAuxNum',
  'CompAuxLib',
  'PieceRef',
  'PieceDate',
  'EcritureLib',
  'Debit',
  'Credit',
  'EcritureLet',
  'DateLet',
  'ValidDate',
  'Montantdevise',
  'Idevise',
]

/** YYYY-MM-DD → YYYYMMDD (FEC's required format). */
export function fecDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso)) return ''
  return iso.slice(0, 10).replace(/-/g, '')
}

/** French decimal: 1250.5 → "1250,50". Rounded to 2 digits. */
export function fecAmount(n: number): string {
  if (!Number.isFinite(n)) return '0,00'
  const rounded = Math.round(n * 100) / 100
  return rounded.toFixed(2).replace('.', ',')
}

/**
 * Normalize a text field for FEC:
 *  - trim
 *  - strip control characters (incl. tabs/newlines that would break parsing)
 *  - truncate to a reasonable 255 chars (DGFiP tolerates longer but readers choke)
 *  - replace `|` (the separator) with a middle dot so a stray pipe in a name
 *    doesn't desync columns.
 */
export function fecText(s: string | null | undefined, max = 255): string {
  if (!s) return ''
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\|/g, '·').trim().slice(0, max)
}

/** Post an amount on one side of an entry; a negative amount goes to the other side. */
function post(side: 'debit' | 'credit', amount: number): Pick<FECRow, 'Debit' | 'Credit'> {
  const onDebit = (side === 'debit') === (amount >= 0)
  const value = fecAmount(Math.abs(amount))
  return onDebit ? { Debit: value, Credit: '0,00' } : { Debit: '0,00', Credit: value }
}

function isCreditNote(invoice: FECInvoice): boolean {
  return invoice.invoice_type === 'avoir'
}

/** Build a normalized auxiliary account number for a client. */
function compAux(company: FECCompany | undefined, invoice: FECInvoice): string {
  if (company) {
    // Prefer SIRET-derived (last 5 digits of SIREN) so client codes are stable.
    if (company.siret && company.siret.length >= 9) return `411${company.siret.slice(4, 9)}`
    return `411${company.id.slice(0, 5).toUpperCase()}`
  }
  // Walk-in / particulier : fallback on invoice number's trailing digits.
  const tail = invoice.invoice_number.replace(/[^0-9]/g, '').slice(-5)
  return `411${tail.padStart(5, '0')}`
}

/**
 * Build the FEC rows for a given period. Entries are ordered chronologically,
 * by journal then by EcritureDate then by EcritureNum.
 */
export function buildFEC(input: BuildFECInput): FECRow[] {
  const { invoices, invoiceLines, payments, companies } = input
  const companyById = new Map(companies.map((c) => [c.id, c]))
  const linesByInvoice = new Map<string, FECInvoiceLine[]>()
  for (const l of invoiceLines) {
    const arr = linesByInvoice.get(l.invoice_id) ?? []
    arr.push(l)
    linesByInvoice.set(l.invoice_id, arr)
  }

  const rows: FECRow[] = []
  const emptyLettrage = { EcritureLet: '', DateLet: '' }
  const noDevise = { Montantdevise: '', Idevise: '' }

  // ------- Journal VE (ventes) -------
  const sortedInvoices = [...invoices].sort((a, b) => a.issue_date.localeCompare(b.issue_date))
  for (const inv of sortedInvoices) {
    const company = inv.company_id ? companyById.get(inv.company_id) : undefined
    const aux = compAux(company, inv)
    const auxLib = fecText(company?.name ?? inv.recipient_name, 100)
    const d = fecDate(inv.issue_date)
    const sign = isCreditNote(inv) ? -1 : 1
    const lib = fecText(`${isCreditNote(inv) ? 'Avoir' : 'Facture'} ${inv.invoice_number} - ${auxLib}`, 200)
    const ecriture = `VE${inv.invoice_number}`

    // Debit client (411)
    rows.push({
      JournalCode: 'VE',
      JournalLib: 'Ventes',
      EcritureNum: ecriture,
      EcritureDate: d,
      CompteNum: '411000',
      CompteLib: 'Clients',
      CompAuxNum: aux,
      CompAuxLib: auxLib,
      PieceRef: inv.invoice_number,
      PieceDate: d,
      EcritureLib: lib,
      ...post('debit', sign * inv.total_ttc),
      ValidDate: d,
      ...emptyLettrage,
      ...noDevise,
    })

    // Credit revenue (706) — one line per invoice line, fall back on a single 706 row
    // if no invoice_lines rows are present.
    const invLines = linesByInvoice.get(inv.id) ?? []
    if (invLines.length === 0) {
      rows.push({
        JournalCode: 'VE',
        JournalLib: 'Ventes',
        EcritureNum: ecriture,
        EcritureDate: d,
        CompteNum: '706000',
        CompteLib: 'Prestations de services',
        CompAuxNum: '',
        CompAuxLib: '',
        PieceRef: inv.invoice_number,
        PieceDate: d,
        EcritureLib: lib,
        ...post('credit', sign * inv.total_ht),
        ValidDate: d,
        ...emptyLettrage,
        ...noDevise,
      })
    } else {
      for (const line of invLines) {
        rows.push({
          JournalCode: 'VE',
          JournalLib: 'Ventes',
          EcritureNum: ecriture,
          EcritureDate: d,
          CompteNum: '706000',
          CompteLib: 'Prestations de services',
          CompAuxNum: '',
          CompAuxLib: '',
          PieceRef: inv.invoice_number,
          PieceDate: d,
          EcritureLib: fecText(`${inv.invoice_number} - ${line.description}`, 200),
          ...post('credit', sign * line.total_ht),
          ValidDate: d,
          ...emptyLettrage,
          ...noDevise,
        })
      }
    }

    // Credit VAT (44571) only when non-zero.
    const tva = inv.tva_amount ?? 0
    if (tva !== 0) {
      rows.push({
        JournalCode: 'VE',
        JournalLib: 'Ventes',
        EcritureNum: ecriture,
        EcritureDate: d,
        CompteNum: '445710',
        CompteLib: 'TVA collectée',
        CompAuxNum: '',
        CompAuxLib: '',
        PieceRef: inv.invoice_number,
        PieceDate: d,
        EcritureLib: lib,
        ...post('credit', sign * tva),
        ValidDate: d,
        ...emptyLettrage,
        ...noDevise,
      })
    }
  }

  // ------- Journal BQ (banque) -------
  const sortedPayments = [...payments].sort((a, b) => a.payment_date.localeCompare(b.payment_date))
  for (const p of sortedPayments) {
    const inv = p.invoice
    const company = inv.company_id ? companyById.get(inv.company_id) : undefined
    const aux = compAux(company, inv)
    const auxLib = fecText(company?.name ?? inv.recipient_name, 100)
    const d = fecDate(p.payment_date)
    const ref = p.reference ?? inv.invoice_number
    const sign = isCreditNote(inv) ? -1 : 1
    const lib = fecText(`${isCreditNote(inv) ? 'Remboursement' : 'Règlement'} ${ref} - ${auxLib}`, 200)
    const ecriture = `BQ${inv.invoice_number}-${p.id.slice(0, 6)}`

    // Debit bank (512)
    rows.push({
      JournalCode: 'BQ',
      JournalLib: 'Banque',
      EcritureNum: ecriture,
      EcritureDate: d,
      CompteNum: '512000',
      CompteLib: 'Banque',
      CompAuxNum: '',
      CompAuxLib: '',
      PieceRef: fecText(ref, 50),
      PieceDate: d,
      EcritureLib: lib,
      ...post('debit', sign * p.amount),
      ValidDate: d,
      ...emptyLettrage,
      ...noDevise,
    })

    // Credit client (411)
    rows.push({
      JournalCode: 'BQ',
      JournalLib: 'Banque',
      EcritureNum: ecriture,
      EcritureDate: d,
      CompteNum: '411000',
      CompteLib: 'Clients',
      CompAuxNum: aux,
      CompAuxLib: auxLib,
      PieceRef: fecText(ref, 50),
      PieceDate: d,
      EcritureLib: lib,
      ...post('credit', sign * p.amount),
      ValidDate: d,
      ...emptyLettrage,
      ...noDevise,
    })
  }

  return rows
}

/** Render rows (plus header) as the pipe-delimited FEC text file. */
export function renderFEC(rows: FECRow[]): string {
  const headerLine = FEC_HEADER.join('|')
  const dataLines = rows.map((r) => FEC_HEADER.map((h) => r[h] ?? '').join('|'))
  return [headerLine, ...dataLines].join('\r\n') + '\r\n'
}

/** Standard FEC filename: SIREN + FEC + YYYYMMDD of fiscal year end. */
export function fecFilename(siretOrSiren: string | null, periodEnd: string): string {
  const siren = (siretOrSiren ?? '000000000').replace(/[^0-9]/g, '').slice(0, 9).padStart(9, '0')
  return `${siren}FEC${fecDate(periodEnd)}.txt`
}

/** Debit/credit totals, for the preview before download. */
export function fecTotals(rows: FECRow[]): { debit: number; credit: number; isBalanced: boolean } {
  const toNum = (s: string) => parseFloat(s.replace(',', '.')) || 0
  let debit = 0
  let credit = 0
  for (const r of rows) {
    debit += toNum(r.Debit)
    credit += toNum(r.Credit)
  }
  const d = Math.round(debit * 100) / 100
  const c = Math.round(credit * 100) / 100
  return { debit: d, credit: c, isBalanced: Math.abs(d - c) < 0.01 }
}
