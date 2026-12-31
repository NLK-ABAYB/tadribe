import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type QualityReview = Tables<'quality_reviews'>

/** Qui doit siéger au conseil de perfectionnement (ind. 20). */
export const REPRESENTED = { apprentis: 'Apprentis', formateurs: 'Formateurs', entreprises: 'Entreprises' } as const

export function useQualityReviews() {
  return useQuery({
    queryKey: ['quality-reviews'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('quality_reviews')
        .select('*')
        .order('review_date', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

/** Creates the review, or replaces it when it has an id. */
export function useSaveQualityReview() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (review: TablesInsert<'quality_reviews'>) => {
      const { error } = await supabase.from('quality_reviews').upsert(review)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quality-reviews'] })
    },
  })
}
