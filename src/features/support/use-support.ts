import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type SupportAction = Tables<'support_actions'>
export type SupportCase = Tables<'support_cases'>
export type ActionKind = 'accompagnement' | 'insertion'

export const CASE_REASONS = {
  difficultes: 'Difficultés en formation ou en entreprise',
  violences: 'Violences ou harcèlement',
  discrimination: 'Discrimination',
  rupture: 'Risque de rupture ou rupture de contrat',
  autre: 'Autre situation',
} as const

export const CASE_OUTCOMES = {
  poursuite: 'Le parcours continue',
  nouvel_employeur: 'Nouvel employeur trouvé',
  rupture: 'Contrat rompu',
  autre: 'Autre issue',
} as const

export function useSupportActions(kind: ActionKind) {
  return useQuery({
    queryKey: ['support-actions', kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('support_actions')
        .select('*')
        .eq('kind', kind)
        .order('action_date', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useSaveSupportAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (action: TablesInsert<'support_actions'>) => {
      const { error } = await supabase.from('support_actions').upsert(action)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['support-actions'] }),
  })
}

/** Réservé à l'administrateur et au gestionnaire, comme dans la base. */
export function useSupportCases(enabled: boolean) {
  return useQuery({
    queryKey: ['support-cases'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('support_cases')
          .select('*, enrollments (beneficiaries:beneficiary_id (first_name, last_name), companies:company_id (name))')
          .order('reported_on', { ascending: false })
          .order('id')
          .range(from, to),
      ),
    enabled,
  })
}

export function useSaveSupportCase() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (supportCase: TablesInsert<'support_cases'>) => {
      const { error } = await supabase.from('support_cases').upsert(supportCase)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-cases'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })
}
