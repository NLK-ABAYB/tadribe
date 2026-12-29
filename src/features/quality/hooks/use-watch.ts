import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type WatchEntry = Tables<'watch_entries'>

export function useWatchEntries() {
  return useQuery({
    queryKey: ['watch-entries'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('watch_entries')
        .select('*')
        .order('recorded_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

function useInvalidateWatch() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['watch-entries'] })
    queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
  }
}

/** Creates the entry, or replaces it when it has an id. */
export function useSaveWatchEntry() {
  return useMutation({
    mutationFn: async (entry: TablesInsert<'watch_entries'>) => {
      const { error } = await supabase.from('watch_entries').upsert(entry)
      if (error) throw error
    },
    onSuccess: useInvalidateWatch(),
  })
}

export function useDeleteWatchEntry() {
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('watch_entries').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: useInvalidateWatch(),
  })
}
