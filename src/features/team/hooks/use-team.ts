import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useStaffTraining() {
  return useQuery({
    queryKey: ['staff-training'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff_training')
        .select('*')
        .order('start_date', { ascending: false, nullsFirst: true })
      if (error) throw error
      return data
    },
  })
}

export function useInterviews() {
  return useQuery({
    queryKey: ['professional-interviews'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('professional_interviews')
        .select('*')
        .order('interview_date', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useCreateStaffTraining() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (training: TablesInsert<'staff_training'>) => {
      const { error } = await supabase.from('staff_training').insert(training)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['staff-training'] })
      queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
    },
  })
}

export function useCreateInterview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (interview: TablesInsert<'professional_interviews'>) => {
      const { error } = await supabase.from('professional_interviews').insert(interview)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['professional-interviews'] }),
  })
}
