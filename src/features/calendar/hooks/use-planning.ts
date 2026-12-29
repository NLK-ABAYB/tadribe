import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'
import type { PlannedSession } from '../lib/planning'

export type PlanningSession = Pick<Tables<'sessions'>, 'id' | 'code' | 'status' | 'is_remote' | 'trainer_id'> &
  PlannedSession & {
    formations: { title: string } | null
    trainers: { first_name: string; last_name: string } | null
    locations: { name: string } | null
  }

export function usePlanning(from: string, to: string) {
  return useQuery({
    queryKey: ['sessions', 'planning', from, to],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          id, code, status, is_remote, trainer_id, start_date, end_date,
          formations:formation_id (title),
          trainers:trainer_id (first_name, last_name),
          locations:location_id (name),
          session_slots (slot_date, start_time, end_time)
        `)
        .neq('status', 'annulee')
        .lte('start_date', to)
        .gte('end_date', from)
        .order('start_date')
      if (error) throw error
      return data as unknown as PlanningSession[]
    },
    placeholderData: keepPreviousData,
    enabled: !!from && !!to,
  })
}
