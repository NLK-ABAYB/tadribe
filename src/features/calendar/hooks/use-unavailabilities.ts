import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

const KEY = 'trainer-unavailabilities'

/** Absences that overlap a period. */
export function useUnavailabilities(from: string, to: string) {
  return useQuery({
    queryKey: [KEY, from, to],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('trainer_unavailabilities')
        .select('id, trainer_id, start_date, end_date, reason')
        .lte('start_date', to)
        .gte('end_date', from)
      if (error) throw error
      return data
    },
    placeholderData: keepPreviousData,
    enabled: !!from && !!to,
  })
}

/** Current and future absences of one trainer. */
export function useTrainerUnavailabilities(trainerId: string, today: string) {
  return useQuery({
    queryKey: [KEY, { trainerId, today }],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('trainer_unavailabilities')
        .select('id, start_date, end_date, reason')
        .eq('trainer_id', trainerId)
        .gte('end_date', today)
        .order('start_date')
      if (error) throw error
      return data
    },
  })
}

export function useAddUnavailability() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (period: TablesInsert<'trainer_unavailabilities'>) => {
      const { error } = await supabase.from('trainer_unavailabilities').insert(period)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  })
}

export function useRemoveUnavailability() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('trainer_unavailabilities').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [KEY] }),
  })
}
