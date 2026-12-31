import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useAdaptations(enrollmentId: string) {
  return useQuery({
    queryKey: ['adaptations', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('individual_adaptations')
        .select('*, disability_partners (name)')
        .eq('enrollment_id', enrollmentId)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useSaveAdaptation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (adaptation: TablesInsert<'individual_adaptations'>) => {
      const { error } = await supabase.from('individual_adaptations').upsert(adaptation)
      if (error) throw error
    },
    onSuccess: (_data, { enrollment_id }) => {
      queryClient.invalidateQueries({ queryKey: ['adaptations', enrollment_id] })
      queryClient.invalidateQueries({ queryKey: ['disability-learners'] })
      queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
    },
  })
}
