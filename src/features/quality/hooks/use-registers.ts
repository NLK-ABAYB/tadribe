import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'
import { nextReference } from '../lib/registers'

export type Complaint = Tables<'complaints'>
export type ImprovementAction = Tables<'improvement_actions'>

type NewRow<T> = Omit<T, 'reference'>

async function newReference(table: 'complaints' | 'improvement_actions', prefix: string) {
  const year = new Date().getFullYear()
  const { data, error } = await supabase.from(table).select('reference').like('reference', `${prefix}-${year}-%`)
  if (error) throw error
  return nextReference(prefix, year, data.map((row) => row.reference))
}

function useInvalidate(key: string) {
  const queryClient = useQueryClient()
  return () => {
    for (const queryKey of [[key], ['qualiopi-metrics'], ['dashboard-stats']]) {
      queryClient.invalidateQueries({ queryKey })
    }
  }
}

export function useComplaints() {
  return useQuery({
    queryKey: ['complaints'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useComplaint(id: string | undefined) {
  return useQuery({
    queryKey: ['complaints', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('complaints').select('*').eq('id', id!).maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

export function useCreateComplaint() {
  return useMutation({
    mutationFn: async (complaint: NewRow<TablesInsert<'complaints'>>) => {
      const reference = await newReference('complaints', 'REC')
      const { data, error } = await supabase
        .from('complaints')
        .insert({ ...complaint, reference })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: useInvalidate('complaints'),
  })
}

export function useUpdateComplaint() {
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'complaints'> & { id: string }) => {
      const { data, error } = await supabase.from('complaints').update(updates).eq('id', id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: useInvalidate('complaints'),
  })
}

export function useImprovementActions() {
  return useQuery({
    queryKey: ['improvement-actions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('improvement_actions')
        .select('*')
        .order('due_date', { ascending: true, nullsFirst: false })
      if (error) throw error
      return data
    },
  })
}

export function useCreateImprovementAction() {
  return useMutation({
    mutationFn: async (action: NewRow<TablesInsert<'improvement_actions'>>) => {
      const reference = await newReference('improvement_actions', 'AME')
      const { data, error } = await supabase
        .from('improvement_actions')
        .insert({ ...action, reference })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: useInvalidate('improvement-actions'),
  })
}

export function useUpdateImprovementAction() {
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'improvement_actions'> & { id: string }) => {
      const { data, error } = await supabase
        .from('improvement_actions')
        .update(updates)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: useInvalidate('improvement-actions'),
  })
}
