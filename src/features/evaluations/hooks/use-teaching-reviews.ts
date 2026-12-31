import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useTeachingReviews(sessionId: string | null | undefined) {
  return useQuery({
    queryKey: ['teaching-reviews', sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('teaching_reviews')
        .select('*')
        .eq('session_id', sessionId!)
        .order('shared_on', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!sessionId,
  })
}

export function useSaveTeachingReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (review: TablesInsert<'teaching_reviews'>) => {
      const { error } = await supabase.from('teaching_reviews').upsert(review, { onConflict: 'evaluation_id' })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teaching-reviews'] })
      queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
    },
  })
}
