import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/** Past programmes, archived by a database trigger (migration 035). */
export function useFormationVersions(formationId: string) {
  return useQuery({
    queryKey: ['formations', formationId, 'versions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('formation_versions')
        .select('*')
        .eq('formation_id', formationId)
        .order('version_number', { ascending: false })
      if (error) throw error
      return data
    },
  })
}
