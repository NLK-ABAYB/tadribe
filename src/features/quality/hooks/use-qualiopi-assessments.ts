import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useQualiopiAssessments() {
  return useQuery({
    queryKey: ['qualiopi-assessments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('qualiopi_assessments').select('*')
      if (error) throw error
      return data
    },
  })
}

export function useSaveQualiopiAssessment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (assessment: TablesInsert<'qualiopi_assessments'>) => {
      const { error } = await supabase
        .from('qualiopi_assessments')
        .upsert(assessment, { onConflict: 'organization_id,indicator_number' })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['qualiopi-assessments'] }),
  })
}
