import { act, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server, SUPABASE_REST, SUPABASE_URL } from '@/test/msw-server'
import { renderHookWithQueryClient } from '@/test/query-client'
import { useDocuments, useUploadDocument } from './use-documents'

const upload = {
  file: new File(['contenu'], 'Diplôme.PDF', { type: '' }),
  title: 'Diplôme',
  document_type: 'diplome' as const,
  organization_id: 'org-1',
  uploaded_by: 'user-1',
  link: { trainer_id: 'trainer-1' },
}

it('lists only the documents of the requested record', async () => {
  let search = new URLSearchParams()
  server.use(
    http.get(`${SUPABASE_REST}/documents`, ({ request }) => {
      search = new URL(request.url).searchParams
      return HttpResponse.json([])
    }),
  )
  const { result } = renderHookWithQueryClient(() => useDocuments({ trainer_id: 'trainer-1' }))
  await waitFor(() => expect(result.current.isSuccess).toBe(true))
  expect(search.get('trainer_id')).toBe('eq.trainer-1')
})

describe('useUploadDocument', () => {
  it('stores the file in the organization folder, then saves its record', async () => {
    let path = ''
    let row: Record<string, unknown> = {}
    server.use(
      http.post(`${SUPABASE_URL}/storage/v1/object/documents/*`, ({ request }) => {
        path = new URL(request.url).pathname.split('/object/documents/')[1]
        return HttpResponse.json({ Key: path, Id: '1' })
      }),
      http.post(`${SUPABASE_REST}/documents`, async ({ request }) => {
        row = (await request.json()) as Record<string, unknown>
        return new HttpResponse(null, { status: 201 })
      }),
    )
    const { result } = renderHookWithQueryClient(() => useUploadDocument())
    await act(() => result.current.mutateAsync(upload))
    expect(path).toMatch(/^org-1\/[0-9a-f-]{36}\.pdf$/)
    expect(row).toMatchObject({ file_url: path, trainer_id: 'trainer-1', mime_type: 'application/pdf' })
  })

  it('removes the file when its record is refused', async () => {
    let removed: unknown
    server.use(
      http.post(`${SUPABASE_URL}/storage/v1/object/documents/*`, () => HttpResponse.json({ Key: 'k', Id: '1' })),
      http.post(`${SUPABASE_REST}/documents`, () => HttpResponse.json({ message: 'refus' }, { status: 403 })),
      http.delete(`${SUPABASE_URL}/storage/v1/object/documents`, async ({ request }) => {
        removed = await request.json()
        return HttpResponse.json([])
      }),
    )
    const { result } = renderHookWithQueryClient(() => useUploadDocument())
    await act(() => expect(result.current.mutateAsync(upload)).rejects.toMatchObject({ message: 'refus' }))
    expect(removed).toEqual({ prefixes: [expect.stringMatching(/^org-1\//)] })
  })
})
