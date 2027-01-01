import { FunctionsHttpError } from '@supabase/supabase-js'
import { useMutation, useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'
import type { BillingInterval, PlanId } from '../../../supabase/functions/billing/plans'

export type Subscription = Tables<'subscriptions'>

export function useSubscription(organizationId: string | null | undefined) {
  return useQuery({
    queryKey: ['subscription', organizationId],
    enabled: !!organizationId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('organization_id', organizationId!)
        .single()
      if (error) throw error
      return data
    },
  })
}

export function useFounderPlaces() {
  return useQuery({
    queryKey: ['founder-places'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('founder_places_left')
      if (error) throw error
      return data
    },
    staleTime: 60_000,
  })
}

type BillingRequest =
  | { action: 'checkout'; plan: PlanId; interval: BillingInterval; accept_terms: boolean }
  | { action: 'portal' }
  | { action: 'sync' }

export async function callBilling(body: BillingRequest): Promise<{ url?: string }> {
  const { data, error } = await supabase.functions.invoke<{ url?: string }>('billing', { body })
  if (error instanceof FunctionsHttpError) {
    const answer = await error.context.json().catch(() => null)
    throw new Error(answer?.error ?? 'Le service de paiement ne répond pas')
  }
  if (error || !data) throw new Error('Le service de paiement ne répond pas')
  return data
}

/** Opens the Stripe page: payment, or management of the current subscription. */
export function useOpenBilling() {
  return useMutation({
    mutationFn: async (body: BillingRequest) => {
      const { url } = await callBilling(body)
      if (!url) throw new Error('Le service de paiement ne répond pas')
      window.location.assign(url)
    },
  })
}

/** Explains why a paid service is refused. The database enforces the same limits. */
export async function checkPlan(service?: 'signature') {
  const { data, error } = await supabase.rpc('my_plan_limits')
  // Not worth blocking on: the database has the last word.
  if (error) return
  const limits = data as { access: boolean; signatures_left: number | null }
  if (!limits.access) {
    throw new Error('Votre accès complet est terminé. Choisissez une offre dans Paramètres, Abonnement.')
  }
  if (service === 'signature' && limits.signatures_left !== null && limits.signatures_left <= 0) {
    throw new Error('Les signatures électroniques comprises dans votre offre sont utilisées pour ce mois-ci.')
  }
}
