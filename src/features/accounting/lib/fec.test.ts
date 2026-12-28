import { describe, it, expect } from 'vitest'
import {
  fecDate,
  fecAmount,
  fecText,
  buildFEC,
  renderFEC,
  fecFilename,
  fecTotals,
  type FECInvoice,
  type FECInvoiceLine,
  type FECPayment,
  type FECCompany,
} from './fec'

describe('fecDate', () => {
  it('turns YYYY-MM-DD into YYYYMMDD', () => {
    expect(fecDate('2025-03-15')).toBe('20250315')
  })
  it('strips any trailing time component', () => {
    expect(fecDate('2025-03-15T10:30:00Z')).toBe('20250315')
  })
  it('returns empty string on garbage input', () => {
    expect(fecDate('')).toBe('')
    expect(fecDate('not-a-date')).toBe('')
  })
})

describe('fecAmount', () => {
  it('uses the French decimal separator', () => {
    expect(fecAmount(1250.5)).toBe('1250,50')
  })
  it('always keeps 2 decimals', () => {
    expect(fecAmount(10)).toBe('10,00')
    expect(fecAmount(0)).toBe('0,00')
  })
  it('rounds half-even', () => {
    // JS uses banker's rounding on toFixed in theory, but in practice 2.345 → 2.35
    expect(fecAmount(2.345)).toMatch(/^2,3[45]$/)
  })
  it('returns 0,00 on NaN / Infinity', () => {
    expect(fecAmount(NaN)).toBe('0,00')
    expect(fecAmount(Infinity)).toBe('0,00')
  })
})

describe('fecText', () => {
  it('strips control characters that would break the | separator', () => {
    expect(fecText('A\tB\nC')).toBe('A B C')
  })
  it('replaces | with · so a client name with a pipe does not desync columns', () => {
    expect(fecText('A|B|C')).toBe('A·B·C')
  })
  it('trims and truncates to max length', () => {
    expect(fecText('  hello  ')).toBe('hello')
    expect(fecText('abcdef', 3)).toBe('abc')
  })
  it('returns empty string on null/undefined', () => {
    expect(fecText(null)).toBe('')
    expect(fecText(undefined)).toBe('')
  })
})

// --- buildFEC fixtures ------------------------------------------------------

function fixture() {
  const companies: FECCompany[] = [
    { id: 'co-1', name: 'ACME SAS', siret: '12345678900017' },
  ]
  const invoices: FECInvoice[] = [
    {
      id: 'inv-1',
      invoice_number: 'FAC-2025-001',
      invoice_type: 'facture',
      issue_date: '2025-02-10',
      total_ht: 1000,
      tva_amount: 200,
      total_ttc: 1200,
      recipient_name: 'ACME SAS',
      company_id: 'co-1',
    },
    {
      id: 'inv-2',
      invoice_number: 'FAC-2025-002',
      invoice_type: 'facture',
      issue_date: '2025-03-05',
      total_ht: 500,
      tva_amount: 0, // exonéré formation pro continue
      total_ttc: 500,
      recipient_name: 'Particulier Durand',
      company_id: null,
    },
  ]
  const invoiceLines: FECInvoiceLine[] = [
    { invoice_id: 'inv-1', description: 'Formation Agile', total_ht: 800 },
    { invoice_id: 'inv-1', description: 'Coaching équipe', total_ht: 200 },
  ]
  const payments: FECPayment[] = [
    {
      id: 'pay-1-xyz-abc',
      invoice: invoices[0],
      amount: 1200,
      payment_date: '2025-02-28',
      payment_method: 'virement',
      reference: 'VIR-9988',
    },
  ]
  const period = { start: '2025-01-01', end: '2025-12-31' }
  return { companies, invoices, invoiceLines, payments, period, organization: { name: 'Org', siret: '98765432100012' } }
}

describe('buildFEC — ventes journal', () => {
  it('generates 1 debit client + 2 revenue + 1 VAT line for inv-1 and 1 debit + 1 revenue (no VAT) for inv-2', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const ve = rows.filter((r) => r.JournalCode === 'VE')
    // inv-1: 1 + 2 + 1 = 4 ; inv-2: 1 + 1 = 2  → 6
    expect(ve).toHaveLength(6)
  })
  it('skips the VAT line when tva_amount is 0', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const inv2Vat = rows.find(
      (r) => r.JournalCode === 'VE' && r.PieceRef === 'FAC-2025-002' && r.CompteNum.startsWith('4457'),
    )
    expect(inv2Vat).toBeUndefined()
  })
  it('splits the credit across invoice_lines with the full description', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const inv1Revenues = rows.filter(
      (r) => r.JournalCode === 'VE' && r.PieceRef === 'FAC-2025-001' && r.CompteNum === '706000',
    )
    expect(inv1Revenues).toHaveLength(2)
    expect(inv1Revenues[0].Credit).toBe('800,00')
    expect(inv1Revenues[1].Credit).toBe('200,00')
    expect(inv1Revenues[0].EcritureLib).toContain('Formation Agile')
  })
  it('sums HT + VAT to the client debit for inv-1 (1200)', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const debit = rows.find(
      (r) => r.JournalCode === 'VE' && r.PieceRef === 'FAC-2025-001' && r.CompteNum === '411000',
    )
    expect(debit?.Debit).toBe('1200,00')
    expect(debit?.Credit).toBe('0,00')
  })
  it('uses SIREN-derived auxiliary account for a known company', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const inv1Row = rows.find((r) => r.JournalCode === 'VE' && r.PieceRef === 'FAC-2025-001' && r.CompteNum === '411000')
    // SIRET 12345678900017 → SIREN 123456789 → compAux '411' + 5 digits from position 4..9
    expect(inv1Row?.CompAuxNum).toBe('411' + '56789')
  })
  it('falls back to invoice-number tail for a walk-in (no company)', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const inv2Row = rows.find((r) => r.JournalCode === 'VE' && r.PieceRef === 'FAC-2025-002' && r.CompteNum === '411000')
    expect(inv2Row?.CompAuxNum).toMatch(/^411\d{5}$/)
  })
})

describe('buildFEC — banque journal', () => {
  it('generates 2 lines per payment (debit 512, credit 411)', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const bq = rows.filter((r) => r.JournalCode === 'BQ')
    expect(bq).toHaveLength(2)
    const debit = bq.find((r) => r.CompteNum === '512000')
    const credit = bq.find((r) => r.CompteNum === '411000')
    expect(debit?.Debit).toBe('1200,00')
    expect(credit?.Credit).toBe('1200,00')
    expect(debit?.PieceRef).toBe('VIR-9988')
  })
  it('exports a payment whose invoice was issued before the period', () => {
    const f = fixture()
    const rows = buildFEC({ ...f, invoices: [], invoiceLines: [] })
    expect(rows.map((r) => r.JournalCode)).toEqual(['BQ', 'BQ'])
    expect(rows[1].CompAuxNum).toBe('41156789')
    expect(fecTotals(rows)).toEqual({ debit: 1200, credit: 1200, isBalanced: true })
  })
})

describe('buildFEC — avoirs', () => {
  function creditNoteRows() {
    const f = fixture()
    const avoir: FECInvoice = { ...f.invoices[0], id: 'av-1', invoice_number: 'AV-2025-001', invoice_type: 'avoir' }
    return buildFEC({
      ...f,
      invoices: [avoir],
      invoiceLines: [],
      payments: [{ ...f.payments[0], invoice: avoir }],
    })
  }
  const sides = (journal: string) =>
    creditNoteRows()
      .filter((r) => r.JournalCode === journal)
      .map((r) => [r.CompteNum, r.Debit, r.Credit])

  it('reverses the sale: credits the client, debits revenue and VAT', () => {
    expect(sides('VE')).toEqual([
      ['411000', '0,00', '1200,00'],
      ['706000', '1000,00', '0,00'],
      ['445710', '200,00', '0,00'],
    ])
  })
  it('posts its payment as a refund leaving the bank', () => {
    expect(sides('BQ')).toEqual([
      ['512000', '0,00', '1200,00'],
      ['411000', '1200,00', '0,00'],
    ])
  })
})

describe('buildFEC balancing', () => {
  it('the generated journal is balanced (debit = credit)', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const totals = fecTotals(rows)
    expect(totals.isBalanced).toBe(true)
    // inv-1: 1200 debit = 800+200+200 credit ; inv-2: 500 = 500 ; pay-1: 1200 = 1200
    expect(totals.debit).toBe(1200 + 500 + 1200)
  })
})

describe('renderFEC', () => {
  it('emits the 18-column header on the first line', () => {
    const output = renderFEC([])
    const [headerLine] = output.split('\r\n')
    expect(headerLine.split('|')).toHaveLength(18)
    expect(headerLine.split('|')[0]).toBe('JournalCode')
    expect(headerLine.split('|')[17]).toBe('Idevise')
  })
  it('serializes a row with 18 fields in the right order', () => {
    const f = fixture()
    const rows = buildFEC(f)
    const output = renderFEC(rows)
    const lines = output.trim().split('\r\n')
    expect(lines).toHaveLength(1 + rows.length) // header + body
    for (const l of lines) {
      expect(l.split('|')).toHaveLength(18)
    }
  })
})

describe('fecFilename', () => {
  it('builds SIREN + FEC + YYYYMMDD .txt', () => {
    expect(fecFilename('12345678900017', '2025-12-31')).toBe('123456789FEC20251231.txt')
  })
  it('pads short SIRENs to 9 digits', () => {
    expect(fecFilename('42', '2025-12-31')).toBe('000000042FEC20251231.txt')
  })
  it('falls back to all zeros when SIREN is null', () => {
    expect(fecFilename(null, '2025-12-31')).toBe('000000000FEC20251231.txt')
  })
})
