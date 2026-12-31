import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { addDays } from '@/lib/dates'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate, Json, Enums } from '@/types/supabase'

type Session = Tables<'sessions'>

interface SessionWithRelations extends Session {
  formations: { title: string; category: Enums<'action_category'>; duration_hours: number | null; objectives: string[] | null } | null
  trainers: { first_name: string; last_name: string; email: string | null } | null
  locations: { name: string; address: Json | null; capacity: number | null } | null
}

export function useSessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          formations:formation_id (title),
          trainers:trainer_id (first_name, last_name),
          locations:location_id (name)
        `)
        .order('start_date', { ascending: false })
      if (error) throw error
      return data as unknown as SessionWithRelations[]
    },
  })
}

export function useSession(id: string | undefined) {
  return useQuery({
    queryKey: ['sessions', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sessions')
        .select(`
          *,
          formations:formation_id (title, category, duration_hours, objectives),
          trainers:trainer_id (first_name, last_name, email),
          locations:location_id (name, address, capacity)
        `)
        .eq('id', id!)
        .single()
      if (error) throw error
      return data as unknown as SessionWithRelations
    },
    enabled: !!id,
  })
}

export function useHasApprentices(id: string | undefined) {
  return useQuery({
    queryKey: ['sessions', id, 'apprentices'],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('enrollments')
        .select('id, beneficiaries:beneficiary_id!inner (is_apprentice)', { count: 'exact', head: true })
        .eq('session_id', id!)
        .eq('beneficiaries.is_apprentice', true)
      if (error) throw error
      return (count ?? 0) > 0
    },
    enabled: !!id,
  })
}

export function useCreateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (session: TablesInsert<'sessions'>) => {
      const { data, error } = await supabase
        .from('sessions')
        .insert(session)
        .select()
        .single()
      if (error) throw error
      return data as Session
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
    },
  })
}

export function useUpdateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'sessions'> & { id: string }) => {
      const { data, error } = await supabase
        .from('sessions')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data as Session
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['sessions'] })
      queryClient.invalidateQueries({ queryKey: ['sessions', variables.id] })
    },
  })
}

interface DuplicateSessionInput {
  session: Session
  slots: Tables<'session_slots'>[]
  /** Days between the original start date and the new one. */
  shift: number
}

export function useDuplicateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ session, slots, shift }: DuplicateSessionInput) => {
      const { data, error } = await supabase
        .from('sessions')
        .insert({
          organization_id: session.organization_id,
          formation_id: session.formation_id,
          trainer_id: session.trainer_id,
          location_id: session.location_id,
          coordinator_id: session.coordinator_id,
          is_remote: session.is_remote,
          remote_url: session.remote_url,
          min_participants: session.min_participants,
          max_participants: session.max_participants,
          notes: session.notes,
          start_date: addDays(session.start_date, shift),
          end_date: addDays(session.end_date, shift),
          status: 'planifiee',
        })
        .select('id')
        .single()
      if (error) throw error
      if (slots.length === 0) return { id: data.id, slotsCopied: true }

      const { error: slotsError } = await supabase.from('session_slots').insert(
        slots.map(({ slot_date, start_time, end_time, period, topic, trainer_id, location_id }) => ({
          session_id: data.id,
          slot_date: addDays(slot_date, shift),
          start_time,
          end_time,
          period,
          topic,
          trainer_id,
          location_id,
        })),
      )
      return { id: data.id, slotsCopied: !slotsError }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sessions'] }),
  })
}
