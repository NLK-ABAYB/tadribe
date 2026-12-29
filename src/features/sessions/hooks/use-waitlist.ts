import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useWaitlist(sessionId: string) {
  return useQuery({
    queryKey: ['waitlist', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('session_waitlist')
        .select('id, beneficiary_id, created_at, beneficiaries:beneficiary_id (first_name, last_name, email, phone)')
        .eq('session_id', sessionId)
        .eq('status', 'en_attente')
        .order('created_at')
      if (error) throw error
      return data
    },
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of ['waitlist', 'enrollments', 'dashboard-stats']) queryClient.invalidateQueries({ queryKey: [key] })
  }
}

export function useJoinWaitlist() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (entry: TablesInsert<'session_waitlist'>) => {
      const { error } = await supabase.from('session_waitlist').insert(entry)
      if (error) throw error
    },
    onSuccess: refresh,
  })
}

export function useEnrollFromWaitlist() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (entryId: string) => {
      const { error } = await supabase.rpc('enroll_from_waitlist', { p_entry: entryId })
      if (error) throw error
    },
    onSuccess: refresh,
  })
}

export function useLeaveWaitlist() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (entryId: string) => {
      const { error } = await supabase.from('session_waitlist').update({ status: 'retire' }).eq('id', entryId)
      if (error) throw error
    },
    onSuccess: refresh,
  })
}
