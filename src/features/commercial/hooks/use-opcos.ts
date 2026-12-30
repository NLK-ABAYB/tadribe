import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export async function fetchOpcos() {
  const { data, error } = await supabase.from('opcos').select('id, code, name').order('name')
  if (error) throw error
  return data
}

export function useOpcos() {
  return useQuery({ queryKey: ['opcos'], queryFn: fetchOpcos, staleTime: Infinity })
}

/** Fills the OPCO of companies that have none, one request per OPCO. */
export function useAssignOpcos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (companiesByOpco: Map<string, string[]>) => {
      for (const [opcoId, ids] of companiesByOpco) {
        for (let i = 0; i < ids.length; i += 100) {
          const { error } = await supabase
            .from('companies')
            .update({ opco_id: opcoId })
            .in('id', ids.slice(i, i + 100))
            .is('opco_id', null)
          if (error) throw error
        }
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['companies'] }),
  })
}
