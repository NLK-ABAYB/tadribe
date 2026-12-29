import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function certificatesQuery() {
  return supabase
    .from('certificates')
    .select(`
      *,
      enrollments!inner (
        beneficiary_id, session_id,
        beneficiaries (first_name, last_name),
        sessions (code, start_date, end_date, formations (title, duration_hours, category))
      )
    `)
    .order('issued_date', { ascending: false })
}

export function useCertificates() {
  return useQuery({
    queryKey: ['certificates'],
    queryFn: async () => {
      const { data, error } = await certificatesQuery()
      if (error) throw error
      return data
    },
  })
}

export type CertificateWithRelations = NonNullable<ReturnType<typeof useCertificates>['data']>[number]

export function useSaveCertificate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...values }: TablesInsert<'certificates'>) => {
      const { error } = id
        ? await supabase.from('certificates').update(values).eq('id', id)
        : await supabase.from('certificates').insert(values)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['certificates'] }),
  })
}

/** Graded quizzes of one learner in one session, the latest first. */
export function useQuizScores(sessionId: string, beneficiaryId: string) {
  return useQuery({
    queryKey: ['evaluation-responses', 'scores', sessionId, beneficiaryId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluation_responses')
        .select('score, evaluations!inner (title, session_id)')
        .eq('beneficiary_id', beneficiaryId)
        .eq('evaluations.session_id', sessionId)
        .in('evaluations.eval_type', ['formative', 'sommative'])
        .not('score', 'is', null)
        .order('submitted_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}
