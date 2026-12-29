import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useNeedsAnalysis(enrollmentId: string) {
  return useQuery({
    queryKey: ['needs-analysis', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('needs_analyses')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useSaveNeedsAnalysis() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (analysis: TablesInsert<'needs_analyses'>) => {
      const { error } = await supabase.from('needs_analyses').upsert(analysis, { onConflict: 'enrollment_id' })
      if (error) throw error
    },
    onSuccess: (_data, { enrollment_id }) =>
      queryClient.invalidateQueries({ queryKey: ['needs-analysis', enrollment_id] }),
  })
}
