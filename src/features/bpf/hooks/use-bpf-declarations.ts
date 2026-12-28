import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

export type BpfDeclaration = Tables<'bpf_declarations'>

/**
 * Aggregate payload computed by the DB RPC (snapshot shape).
 * Mirrors public.compute_bpf_aggregates return.
 */
export interface BpfAggregates {
  year: number
  computed_at: string
  revenue: {
    total_ht: number
    total_ttc: number
    amount_paid: number
    count_issued: number
  }
  sessions_count: number
  stagiaires_total: number
  heures_stagiaires_total: number
  apprentis_count: number
  psh_count: number
  by_category: {
    category: 'af' | 'bc' | 'vae' | 'cfa'
    stagiaires: number
    heures_stagiaires: number
  }[]
}

export function useBpfDeclarations() {
  return useQuery({
    queryKey: ['bpf-declarations'],
    queryFn: async (): Promise<BpfDeclaration[]> => {
      const { data, error } = await supabase
        .from('bpf_declarations')
        .select('*')
        .order('year', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useBpfDeclaration(year: number | null | undefined) {
  return useQuery({
    queryKey: ['bpf-declarations', year],
    queryFn: async (): Promise<BpfDeclaration | null> => {
      const { data, error } = await supabase
        .from('bpf_declarations')
        .select('*')
        .eq('year', year!)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: year != null,
  })
}

/**
 * Compute aggregates live from invoices/enrollments/sessions/formations.
 * Doesn't touch bpf_declarations — read-only side effect.
 */
export function useBpfAggregates(
  orgId: string | null | undefined,
  year: number | null | undefined,
) {
  return useQuery({
    queryKey: ['bpf-aggregates', orgId, year],
    queryFn: async (): Promise<BpfAggregates> => {
      const { data, error } = await supabase.rpc('compute_bpf_aggregates', {
        org: orgId!,
        bpf_year: year!,
      })
      if (error) throw error
      return data as unknown as BpfAggregates
    },
    enabled: !!orgId && year != null,
  })
}

export function useUpsertBpfDeclaration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (
      declaration: TablesInsert<'bpf_declarations'>,
    ): Promise<BpfDeclaration> => {
      const { data, error } = await supabase
        .from('bpf_declarations')
        .upsert(declaration, { onConflict: 'organization_id,year' })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bpf-declarations'] })
    },
  })
}

export function useUpdateBpfDeclaration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: TablesUpdate<'bpf_declarations'> & { id: string }): Promise<BpfDeclaration> => {
      const { data, error } = await supabase
        .from('bpf_declarations')
        .update(patch)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bpf-declarations'] })
    },
  })
}
