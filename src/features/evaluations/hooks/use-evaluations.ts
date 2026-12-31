import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { fetchAll } from '@/lib/fetch-all'
import { useAuthContext } from '@/features/auth/auth-context'
import { TRAINEE_SURVEYS, type AnswerKey, type Question } from '../lib/survey'
import type { Json, Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

type Evaluation = Tables<'evaluations'>
type EvaluationResponse = Tables<'evaluation_responses'>

export interface EvaluationWithRelations extends Evaluation {
  sessions: { code: string | null; formations: { title: string } | null } | null
  evaluation_responses?: { answers: Json }[]
}

export function useEvaluations() {
  return useQuery({
    queryKey: ['evaluations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluations')
        .select(`
          *,
          sessions:session_id (code, formations:formation_id (title)),
          evaluation_responses (answers)
        `)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data as unknown as EvaluationWithRelations[]
    },
  })
}

export function useEvaluation(id: string | undefined) {
  return useQuery({
    queryKey: ['evaluations', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluations')
        .select(`
          *,
          sessions:session_id (code, formations:formation_id (title))
        `)
        .eq('id', id!)
        .single()
      if (error) throw error
      return data as unknown as EvaluationWithRelations
    },
    enabled: !!id,
  })
}

export function useEvaluationResponses(evaluationId: string | undefined) {
  return useQuery({
    queryKey: ['evaluation-responses', evaluationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluation_responses')
        .select(`
          *,
          beneficiaries:beneficiary_id (first_name, last_name)
        `)
        .eq('evaluation_id', evaluationId!)
        .order('submitted_at', { ascending: false })
      if (error) throw error
      return data as unknown as (EvaluationResponse & {
        beneficiaries: { first_name: string; last_name: string } | null
      })[]
    },
    enabled: !!evaluationId,
  })
}

export function useTrainerSurveys(trainerId: string) {
  return useQuery({
    queryKey: ['evaluations', 'trainer', trainerId],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('evaluations')
          .select(`
            id, title, questions, evaluation_responses (answers),
            sessions:session_id!inner (start_date, trainer_id, formations:formation_id (title))
          `)
          .eq('sessions.trainer_id', trainerId)
          .in('eval_type', TRAINEE_SURVEYS)
          .order('scheduled_date', { ascending: false })
          .order('id')
          .range(from, to),
      ),
  })
}

export function useCreateEvaluation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (evaluation: TablesInsert<'evaluations'>) => {
      const { data, error } = await supabase
        .from('evaluations')
        .insert(evaluation)
        .select()
        .single()
      if (error) throw error
      return data as Evaluation
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluations'] })
    },
  })
}

export function useUpdateEvaluation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<'evaluations'> & { id: string }) => {
      const { data, error } = await supabase.from('evaluations').update(updates).eq('id', id).select().single()
      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluations'] })
    },
  })
}

export function useSubmitResponse() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (response: TablesInsert<'evaluation_responses'>) => {
      const { data, error } = await supabase
        .from('evaluation_responses')
        .insert(response)
        .select()
        .single()
      if (error) throw error
      return data as EvaluationResponse
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['evaluation-responses'] })
      queryClient.invalidateQueries({ queryKey: ['my-evaluations'] })
    },
  })
}

export function useAnswerKey(evaluationId: string | undefined) {
  return useQuery({
    queryKey: ['answer-key', evaluationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluation_answer_keys')
        .select('answers')
        .eq('evaluation_id', evaluationId!)
        .maybeSingle()
      if (error) throw error
      return (data?.answers ?? {}) as AnswerKey
    },
    enabled: !!evaluationId,
  })
}

export function useSaveQuiz() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, questions, answerKey }: { id: string; questions: Question[]; answerKey: AnswerKey }) => {
      const { error } = await supabase.rpc('save_quiz', {
        p_evaluation: id,
        p_questions: questions as unknown as Json,
        p_answers: answerKey,
      })
      if (error) throw error
    },
    onSuccess: async (_data, { id }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['evaluations'] }),
        queryClient.invalidateQueries({ queryKey: ['answer-key', id] }),
      ])
    },
  })
}

export function useAnalysis(evaluationId: string | undefined) {
  return useQuery({
    queryKey: ['evaluation-analysis', evaluationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('evaluation_analyses')
        .select('*')
        .eq('evaluation_id', evaluationId!)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!evaluationId,
  })
}

export function useSaveAnalysis() {
  const { profile } = useAuthContext()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (analysis: Pick<TablesInsert<'evaluation_analyses'>, 'evaluation_id' | 'content'>) => {
      const { error } = await supabase
        .from('evaluation_analyses')
        .upsert({ ...analysis, updated_by: profile?.id, updated_at: new Date().toISOString() })
      if (error) throw error
    },
    onSuccess: (_, { evaluation_id }) => {
      queryClient.invalidateQueries({ queryKey: ['evaluation-analysis', evaluation_id] })
    },
  })
}
