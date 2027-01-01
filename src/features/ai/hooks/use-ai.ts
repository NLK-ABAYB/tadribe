import { FunctionsHttpError } from '@supabase/supabase-js'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { checkPlan } from '@/features/billing/use-billing'
import type { Tables } from '@/types/supabase'

export type WatchSuggestion = Tables<'watch_suggestions'>

export interface FormationInput {
  title: string
  category?: string
  modality?: string
  duration_hours?: string | number | null
  duration_days?: string | number | null
  target_audience?: string | null
  prerequisites?: string | null
  objectives?: string
  notes?: string
}

export interface FormationSheetDraft {
  objectives: string[]
  prerequisites: string
  target_audience: string
  teaching_methods: string
  assessment_methods: string
  pedagogical_scenario: string
}

export interface FormationProgramDraft {
  modules: { title: string; duration_hours: number; content: string }[]
}

async function callAssistant<T>(body: Record<string, unknown>): Promise<T> {
  await checkPlan()
  const { data, error } = await supabase.functions.invoke<T>('ai-assistant', { body })
  if (error instanceof FunctionsHttpError) {
    const answer = await error.context.json().catch(() => null)
    throw new Error(answer?.error ?? 'La proposition n’a pas pu être rédigée')
  }
  if (error || !data) throw new Error('Le service IA ne répond pas')
  return data
}

export function useFormationSheetDraft() {
  return useMutation({
    mutationFn: async (input: FormationInput) =>
      (await callAssistant<{ draft: FormationSheetDraft }>({ kind: 'formation_sheet', input })).draft,
  })
}

export function useFormationProgramDraft() {
  return useMutation({
    mutationFn: async (input: FormationInput) =>
      (await callAssistant<{ draft: FormationProgramDraft }>({ kind: 'formation_program', input })).draft,
  })
}

export interface ActionProposal {
  title: string
  description: string
}

export interface SurveyAnalysisDraft {
  summary: string
  strengths: string[]
  weaknesses: string[]
  actions: ActionProposal[]
}

/** `excluded`: comments about health, which are not sent to the AI. */
export function useSurveyAnalysis() {
  return useMutation({
    mutationFn: (id: string) =>
      callAssistant<{ draft: SurveyAnalysisDraft; excluded: number }>({ kind: 'survey_analysis', id }),
  })
}

export function useComplaintHelp() {
  return useMutation({
    mutationFn: async (id: string) =>
      (
        await callAssistant<{ draft: { causes: string[]; checks: string[]; response: string } }>({
          kind: 'complaint_help',
          id,
        })
      ).draft,
  })
}

export function useReviewDraft() {
  return useMutation({
    mutationFn: async () =>
      (
        await callAssistant<{ draft: { summary: string; findings: string[]; decisions: string[] } }>({
          kind: 'review_draft',
        })
      ).draft,
  })
}

const RUN_LIMIT_MS = 10 * 60_000

/** Latest search of regulatory news. The server drops a run after ten minutes, so does this. */
export function useLastWatchRun() {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: ['ai-watch-run'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_usage')
        .select('id, status, created_at')
        .eq('kind', 'watch')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      const age = Date.now() - Date.parse(data.created_at)
      const running = data.status === 'running' && age < RUN_LIMIT_MS
      if (!running) queryClient.invalidateQueries({ queryKey: ['watch-suggestions'] })
      return { ...data, running, failed: data.status !== 'done' && !running }
    },
    refetchInterval: (query) => (query.state.data?.running ? 5000 : false),
  })
}

export function useWatchSuggestions() {
  return useQuery({
    queryKey: ['watch-suggestions'],
    queryFn: async () => {
      const since = new Date(Date.now() - 120 * 86_400_000).toISOString()
      const { data, error } = await supabase
        .from('watch_suggestions')
        .select('*')
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(40)
      if (error) throw error
      return data
    },
  })
}

export function useStartWatch() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => callAssistant<{ started: boolean }>({ kind: 'watch' }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['ai-watch-run'] }),
  })
}
