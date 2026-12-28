import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { waitFor } from '@testing-library/react'
import { server, SUPABASE_REST } from '@/test/msw-server'
import { renderHookWithQueryClient } from '@/test/query-client'
import { useFECData } from './use-fec-data'

const company = { id: 'co-1', name: 'ACME', siret: '12345678900017' }

function invoice(n: number, issue_date: string) {
  return {
    id: `inv-${n}`,
    invoice_number: `FAC-${n}`,
    invoice_type: 'facture',
    issue_date,
    total_ht: 100,
    tva_amount: 0,
    total_ttc: 100,
    recipient_name: 'ACME',
    company_id: 'co-1',
    companies: company,
  }
}

function page<T>(request: Request, rows: T[], serverCap: number) {
  const params = new URL(request.url).searchParams
  const offset = Number(params.get('offset') ?? 0)
  const limit = Math.min(Number(params.get('limit')), serverCap)
  return HttpResponse.json(rows.slice(offset, offset + limit))
}

describe('useFECData', () => {
  it('keeps a payment whose invoice was issued before the period, with its client', async () => {
    server.use(
      http.get(`${SUPABASE_REST}/invoices`, () => HttpResponse.json([])),
      http.get(`${SUPABASE_REST}/payments`, ({ request }) =>
        page(
          request,
          [
            {
              id: 'pay-1',
              amount: 100,
              payment_date: '2025-01-15',
              payment_method: 'virement',
              reference: null,
              invoices: invoice(1, '2024-12-20'),
            },
          ],
          1000,
        ),
      ),
    )
    const { result } = renderHookWithQueryClient(() => useFECData('org-1', '2025-01-01', '2025-12-31'))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.invoices).toEqual([])
    expect(result.current.data?.payments[0].invoice.invoice_number).toBe('FAC-1')
    expect(result.current.data?.companies).toEqual([company])
  })

  it('reads every page when the server caps its responses', async () => {
    const rows = Array.from({ length: 1201 }, (_, i) => ({ ...invoice(i, '2025-03-01'), invoice_lines: [] }))
    server.use(
      http.get(`${SUPABASE_REST}/invoices`, ({ request }) => page(request, rows, 500)),
      http.get(`${SUPABASE_REST}/payments`, () => HttpResponse.json([])),
    )
    const { result } = renderHookWithQueryClient(() => useFECData('org-1', '2025-01-01', '2025-12-31'))
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(new Set(result.current.data?.invoices.map((i) => i.id)).size).toBe(1201)
  })
})
