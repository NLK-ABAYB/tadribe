import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { SendResult } from '@/features/welcome/use-welcome'

const MAX_PER_CALL = 50

export interface SurveyRecipient {
  id: string
  name: string
  email: string | null
  sent_at: string | null
  reminded_at: string | null
  last_error: string | null
}

export function useSurveyRecipients(evaluationId: string) {
  return useQuery({
    queryKey: ['survey-recipients', evaluationId],
    queryFn: async (): Promise<SurveyRecipient[]> => {
      const { data, error } = await supabase.rpc('survey_recipients', { p_evaluation: evaluationId })
      if (error) throw error
      return data.map((r) => ({
        // Generated types ignore that one of the two is always null.
        id: (r.beneficiary_id as string | null) ?? r.company_id,
        name: r.name,
        email: r.email,
        sent_at: r.sent_at,
        reminded_at: r.reminded_at,
        last_error: r.last_error,
      }))
    },
  })
}

export function useSendSurvey(evaluationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ ids, reminder }: { ids: string[]; reminder: boolean }): Promise<SendResult> => {
      const { data, error } = await supabase.functions.invoke<SendResult>('survey-send', {
        body: { evaluation_id: evaluationId, recipient_ids: ids.slice(0, MAX_PER_CALL), reminder },
      })
      if (error instanceof FunctionsHttpError) {
        const answer = await error.context.json().catch(() => null)
        throw new Error(answer?.error ?? 'L’envoi a échoué')
      }
      if (error || !data) throw new Error('Le service d’envoi ne répond pas')
      return data
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['survey-recipients', evaluationId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })
}
