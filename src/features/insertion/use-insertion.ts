import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useOutcomes(enrollmentId: string) {
  return useQuery({
    queryKey: ['outcomes', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('outcome_followups')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('months')
      if (error) throw error
      return data
    },
  })
}

export function useOutcomeBoard() {
  return useQuery({
    queryKey: ['outcomes', 'board'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('enrollments')
          .select(`
            id, completion_date,
            beneficiaries:beneficiary_id (first_name, last_name, email, phone, is_apprentice),
            sessions:session_id (end_date, formations:formation_id (title, category, certification_id)),
            outcome_followups (months, situation)
          `)
          .eq('status', 'termine')
          .order('id')
          .range(from, to),
      ),
  })
}

export function useSaveOutcome() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (outcome: TablesInsert<'outcome_followups'>) => {
      const { error } = await supabase
        .from('outcome_followups')
        .upsert(outcome, { onConflict: 'enrollment_id,months' })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['outcomes'] }),
  })
}
