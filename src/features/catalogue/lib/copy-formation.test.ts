import { expect, it } from 'vitest'
import type { Tables } from '@/types/supabase'
import { copyFormation } from './copy-formation'

it('keeps the content but not the identity nor the results', () => {
  const copy = copyFormation({
    id: 'f', title: 'Excel', code: 'XL', version: 4, mcf_id: 'M1', satisfaction_rate: 96, objectives: ['Trier'],
  } as Tables<'formations'>)
  // undefined keys are dropped from the request, so the database assigns a new id.
  expect(JSON.parse(JSON.stringify(copy))).toMatchObject({ title: 'Excel (copie)', code: null, version: 1, mcf_id: null, satisfaction_rate: null, objectives: ['Trier'] })
  expect(JSON.parse(JSON.stringify(copy))).not.toHaveProperty('id')
})
