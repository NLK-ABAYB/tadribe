import { describe, expect, it } from 'vitest'
import { http, HttpResponse } from 'msw'
import { waitFor } from '@testing-library/react'
import { server, SUPABASE_REST } from '@/test/msw-server'
import { renderHookWithQueryClient } from '@/test/query-client'
import { useBeneficiaries, useUpdateBeneficiary } from './use-beneficiaries'

describe('confidential fields', () => {
  it('never go into the table the employer reads', async () => {
    const sent: Record<string, unknown> = {}
    server.use(
      http.patch(`${SUPABASE_REST}/beneficiaries`, async ({ request }) => {
        sent.own = await request.json()
        return HttpResponse.json({ id: 'b', organization_id: 'o' })
      }),
      http.post(`${SUPABASE_REST}/beneficiary_private`, async ({ request }) => {
        sent.confidential = await request.json()
        return new HttpResponse(null, { status: 201 })
      }),
    )
    const { result } = renderHookWithQueryClient(() => useUpdateBeneficiary())
    await result.current.mutateAsync({
      id: 'b', first_name: 'Lea', has_disability: true, disability_details: 'Écran adapté', disability_consent: true, notes: 'n',
    })
    expect(sent.own).toEqual({ first_name: 'Lea' })
    expect(sent.confidential).toEqual({
      id: 'b', organization_id: 'o', has_disability: true, disability_details: 'Écran adapté', disability_consent: true, notes: 'n',
    })
  })

  it('are merged back for the team', async () => {
    server.use(
      http.get(`${SUPABASE_REST}/beneficiaries`, () =>
        HttpResponse.json([
          { id: 'a', notes: null, beneficiary_private: { has_disability: true, disability_details: null, disability_consent: true, notes: 'n' } },
          { id: 'b', beneficiary_private: null },
        ]),
      ),
    )
    const { result } = renderHookWithQueryClient(() => useBeneficiaries())
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.map((b) => [b.has_disability, b.notes])).toEqual([[true, 'n'], [false, null]])
  })
})
