import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { storeFile } from '@/features/documents/hooks/use-documents'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

/** `formationId` narrows the list to one formation. */
export function useResources(formationId?: string) {
  return useQuery({
    queryKey: ['resources', { formationId }],
    queryFn: async () => {
      let query = supabase.from('pedagogical_resources').select('*, formations (title)').order('title')
      if (formationId) query = query.eq('formation_id', formationId)
      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export type ResourceWithFormation = NonNullable<ReturnType<typeof useResources>['data']>[number]

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['resources'] })
    queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
  }
}

export function useSaveResource() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async ({ file, id, ...values }: TablesInsert<'pedagogical_resources'> & { file?: File | null }) => {
      if (id) {
        const { error } = await supabase.from('pedagogical_resources').update(values).eq('id', id)
        if (error) throw error
        return
      }
      const file_url = file ? await storeFile(values.organization_id, file) : null
      const { error } = await supabase.from('pedagogical_resources').insert({ ...values, file_url })
      if (error) {
        if (file_url) await supabase.storage.from('documents').remove([file_url])
        throw error
      }
    },
    onSuccess: refresh,
  })
}

/** The file goes first: if that fails, the resource stays listed and can be deleted again. */
export function useDeleteResource() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async (resource: Pick<Tables<'pedagogical_resources'>, 'id' | 'file_url'>) => {
      if (resource.file_url) {
        const { error } = await supabase.storage.from('documents').remove([resource.file_url])
        if (error) throw error
      }
      const { error } = await supabase.from('pedagogical_resources').delete().eq('id', resource.id)
      if (error) throw error
    },
    onSuccess: refresh,
  })
}
