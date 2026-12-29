import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

export type Subcontractor = Tables<'subcontractors'>

export interface SubcontractorEvaluation extends Tables<'subcontractor_evaluations'> {
  sessions: { code: string | null; formations: { title: string } | null } | null
}

export function useSubcontractors() {
  return useQuery({
    queryKey: ['subcontractors'],
    queryFn: async () => {
      const { data, error } = await supabase.from('subcontractors').select('*').order('name')
      if (error) throw error
      return data
    },
  })
}

export function useSubcontractor(id: string | undefined) {
  return useQuery({
    queryKey: ['subcontractors', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('subcontractors').select('*').eq('id', id!).maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!id,
  })
}

function useInvalidate() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of ['subcontractors', 'subcontractor-evaluations', 'qualiopi-metrics']) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }
}

export function useCreateSubcontractor() {
  return useMutation({
    mutationFn: async (subcontractor: TablesInsert<'subcontractors'>) => {
      const { data, error } = await supabase.from('subcontractors').insert(subcontractor).select().single()
      if (error) throw error
      return data
    },
    onSuccess: useInvalidate(),
  })
}

export function useUpdateSubcontractor() {
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'subcontractors'> & { id: string }) => {
      const { error } = await supabase.from('subcontractors').update(updates).eq('id', id).select().single()
      if (error) throw error
    },
    onSuccess: useInvalidate(),
  })
}

export function useSubcontractorEvaluations(subcontractorId: string) {
  return useQuery({
    queryKey: ['subcontractor-evaluations', subcontractorId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subcontractor_evaluations')
        .select('*, sessions:session_id (code, formations:formation_id (title))')
        .eq('subcontractor_id', subcontractorId)
        .order('evaluated_at', { ascending: false })
      if (error) throw error
      return data as unknown as SubcontractorEvaluation[]
    },
  })
}

export function useCreateSubcontractorEvaluation() {
  return useMutation({
    mutationFn: async (evaluation: TablesInsert<'subcontractor_evaluations'>) => {
      const { error } = await supabase.from('subcontractor_evaluations').insert(evaluation)
      if (error) throw error
    },
    onSuccess: useInvalidate(),
  })
}
