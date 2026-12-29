import type { Tables, TablesInsert } from '@/types/supabase'

/** Results, CPF number and publication belong to the original only. */
export function copyFormation(formation: Tables<'formations'>): TablesInsert<'formations'> {
  return {
    ...formation,
    id: undefined,
    created_at: undefined,
    updated_at: undefined,
    title: `${formation.title} (copie)`,
    code: null,
    version: 1,
    mcf_id: null,
    published_at: null,
    satisfaction_rate: null,
    success_rate: null,
    completion_rate: null,
    insertion_rate: null,
    results_updated_at: null,
  }
}
