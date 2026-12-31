import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'
import type { Slot } from './schedule'

export function useOnboardingSettings(organizationId: string | null | undefined) {
  return useQuery({
    queryKey: ['onboarding-settings', organizationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('onboarding_settings')
        .select('*')
        .eq('organization_id', organizationId!)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!organizationId,
  })
}

export function useSaveOnboardingSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (settings: TablesInsert<'onboarding_settings'>) => {
      const { error } = await supabase.from('onboarding_settings').upsert(settings)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['onboarding-settings'] }),
  })
}

/** Lien personnel et preuve d'acceptation : lisibles par l'équipe et par la personne inscrite. */
export function useWelcomes(enrollmentIds: string[]) {
  return useQuery({
    queryKey: ['enrollment-welcomes', enrollmentIds],
    queryFn: async () => {
      const { data, error } = await supabase.from('enrollment_welcomes').select('*').in('enrollment_id', enrollmentIds)
      if (error) throw error
      return data
    },
    enabled: enrollmentIds.length > 0,
  })
}

const MAX_PER_CALL = 50

export interface SendResult {
  sent: number
  failed: { name: string; reason: string }[]
}

export function useSendWelcome() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (enrollmentIds: string[]): Promise<SendResult> => {
      const { data, error } = await supabase.functions.invoke<SendResult>('enrollment-welcome', {
        body: { enrollment_ids: enrollmentIds.slice(0, MAX_PER_CALL) },
      })
      if (error instanceof FunctionsHttpError) {
        const answer = await error.context.json().catch(() => null)
        throw new Error(answer?.error ?? 'L’envoi a échoué')
      }
      if (error || !data) throw new Error('Le service d’envoi ne répond pas')
      return data
    },
    onSettled: () => {
      for (const key of ['enrollments', 'enrollment-welcomes', 'document-emails', 'dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] })
      }
    },
  })
}

type Organization = Tables<'organizations'>
type Formation = Tables<'formations'>

export interface PublicWelcome {
  beneficiary: { first_name: string; last_name: string }
  organization: Pick<
    Organization,
    'name' | 'siret' | 'nda' | 'email' | 'phone' | 'website' | 'address' | 'logo_url' | 'tva_exempt'
  > & { legal_mentions: string | null }
  formation: Pick<Formation, 'title' | 'objectives' | 'prerequisites' | 'duration_hours' | 'accessibility'>
  session: { code: string | null; start_date: string; end_date: string; is_remote: boolean | null; remote_url: string | null }
  location: { name: string; address: unknown } | null
  trainer: { first_name: string; last_name: string } | null
  slots: Slot[]
  disability_contact: { name: string; email: string | null; phone: string | null } | null
  has_booklet: boolean
  has_rules: boolean
  rules_accepted_at: string | null
}

export function usePublicWelcome(token: string) {
  return useQuery({
    queryKey: ['public-welcome', token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_enrollment_welcome', { p_token: token })
      if (error) throw error
      return data as unknown as PublicWelcome | null
    },
    retry: false,
  })
}

export function useAcceptRules(token: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await supabase.rpc('accept_internal_rules', { p_token: token, p_name: name })
      if (error) throw new Error(error.message)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['public-welcome', token] })
      queryClient.invalidateQueries({ queryKey: ['enrollment-welcomes'] })
    },
  })
}

export function welcomeDocumentUrl(token: string, kind: 'booklet' | 'rules'): string {
  return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/enrollment-welcome?t=${encodeURIComponent(token)}&d=${kind}`
}
