import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export interface InteractionWithRelations extends Tables<'interactions'> {
  contacts: { first_name: string; last_name: string } | null
  profiles: { first_name: string; last_name: string } | null
}

export function useInteractions(companyId: string) {
  return useQuery({
    queryKey: ['interactions', companyId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('interactions')
        .select('*, contacts:contact_id (first_name, last_name), profiles:performed_by (first_name, last_name)')
        .eq('company_id', companyId)
        .order('interaction_date', { ascending: false })
      if (error) throw error
      return data as unknown as InteractionWithRelations[]
    },
  })
}

export function useCreateInteraction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (interaction: TablesInsert<'interactions'>) => {
      const { error } = await supabase.from('interactions').insert(interaction)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['interactions'] }),
  })
}
