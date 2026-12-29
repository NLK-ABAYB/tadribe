import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useCertifications() {
  return useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('certifications')
        .select('*, formations (id, title)')
        .order('title')
      if (error) throw error
      return data
    },
  })
}

export type CertificationWithFormations = NonNullable<ReturnType<typeof useCertifications>['data']>[number]

export function useSaveCertification() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...values }: TablesInsert<'certifications'>) => {
      const { error } = id
        ? await supabase.from('certifications').update(values).eq('id', id)
        : await supabase.from('certifications').insert(values)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['certifications'] }),
  })
}
