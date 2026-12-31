import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type Period = Tables<'apprenticeship_periods'>
export type Visit = Tables<'apprentice_visits'>

/** Apprentis dont le parcours est en cours ou va commencer. */
export function useApprentices() {
  return useQuery({
    queryKey: ['apprenticeship', 'list'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('enrollments')
          .select(`
            id, status, apprentice_checklist,
            beneficiaries:beneficiary_id!inner (first_name, last_name, birth_date, tutor_contact_id, is_apprentice),
            sessions:session_id (start_date, end_date, formations:formation_id (title)),
            companies:company_id (name),
            apprenticeship_periods (period_end, apprentice_comment_at, tutor_comment_at),
            apprentice_visits (visit_date, summary)
          `)
          .eq('beneficiaries.is_apprentice', true)
          .in('status', ['confirme', 'en_formation'])
          .order('id')
          .range(from, to),
      ),
  })
}

export function usePeriods(enrollmentId: string) {
  return useQuery({
    queryKey: ['apprenticeship', 'periods', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('apprenticeship_periods')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('period_start', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: ['apprenticeship'] })
}

export type PeriodInput = Pick<
  Period,
  'organization_id' | 'enrollment_id' | 'period_start' | 'period_end' | 'centre_work' | 'company_work' | 'next_goals'
>

export function useSavePeriod() {
  return useMutation({
    mutationFn: async ({ id, ...period }: PeriodInput & { id?: string }) => {
      const { period_start, period_end, centre_work, company_work, next_goals } = period
      const { error } = id
        ? await supabase
            .from('apprenticeship_periods')
            .update({ period_start, period_end, centre_work, company_work, next_goals })
            .eq('id', id)
        : await supabase.from('apprenticeship_periods').insert(period)
      if (error) throw error
    },
    onSuccess: useRefresh(),
  })
}

/** L'apprenti et l'entreprise écrivent chacun leur avis ; la base décide lequel d'après le compte. */
export function useCommentPeriod() {
  return useMutation({
    mutationFn: async ({ id, comment }: { id: string; comment: string }) => {
      const { error } = await supabase.rpc('comment_apprenticeship_period', { p_period: id, p_comment: comment })
      if (error) throw error
    },
    onSuccess: useRefresh(),
  })
}

export function useVisits(enrollmentId: string) {
  return useQuery({
    queryKey: ['apprenticeship', 'visits', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('apprentice_visits')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('visit_date', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useSaveVisit() {
  return useMutation({
    mutationFn: async (visit: TablesInsert<'apprentice_visits'>) => {
      const { error } = await supabase.from('apprentice_visits').upsert(visit)
      if (error) throw error
    },
    onSuccess: useRefresh(),
  })
}
