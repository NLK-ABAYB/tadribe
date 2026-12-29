import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { TablesInsert, TablesUpdate } from '@/types/supabase'

export function useAbsences() {
  return useQuery({
    queryKey: ['attendances', 'absences'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('attendances')
          .select(`
            id, enrollment_id, absence_reason, absence_justified, signaled_to_funder,
            session_slots!inner (slot_date),
            enrollments!inner (
              beneficiaries!inner (first_name, last_name, email, phone),
              sessions!inner (id, formations!inner (title)),
              funding_dossiers (id, funder_name, funding_type, status)
            )
          `)
          .eq('is_present', false)
          .order('id')
          .range(from, to),
      ),
  })
}

export function useAbsenceReminders() {
  return useQuery({
    queryKey: ['absence-reminders'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase.from('absence_reminders').select('enrollment_id, sent_on, channel').order('id').range(from, to),
      ),
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of ['attendances', 'absence-reminders', 'dashboard-stats']) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }
}

export function useRecordAbsenceReminder() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (reminder: TablesInsert<'absence_reminders'>) => {
      const { error } = await supabase.from('absence_reminders').insert(reminder)
      if (error) throw error
    },
    onSuccess: refresh,
  })
}

export function useUpdateAbsences() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async ({ ids, updates }: { ids: string[]; updates: TablesUpdate<'attendances'> }) => {
      const { error } = await supabase.from('attendances').update(updates).in('id', ids)
      if (error) throw error
    },
    onSuccess: refresh,
  })
}
