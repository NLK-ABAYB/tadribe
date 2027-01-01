export type PlanId = 'independant' | 'equipe' | 'fondateur'
export type BillingInterval = 'month' | 'year'

export interface Plan {
  id: PlanId
  name: string
  who: string
  /** In euros. */
  month?: number
  year: number
  features: string[]
  /** Electronic signatures sent each month, see signatures_left() in the database. */
  signatures: number
}

/**
 * Changing an amount here creates a new price in Stripe at the next payment.
 * Organizations already subscribed keep the price they signed for.
 */
export const PLANS: Plan[] = [
  {
    id: 'independant',
    name: 'Indépendant',
    who: 'Une seule personne gère l’organisme.',
    month: 29,
    year: 290,
    features: ['Un compte administratif', 'Comptes formateurs, apprenants et entreprises illimités', 'Toutes les fonctions'],
    signatures: 3,
  },
  {
    id: 'equipe',
    name: 'Équipe et CFA',
    who: 'Plusieurs personnes gèrent les dossiers.',
    month: 59,
    year: 590,
    features: ['Comptes administratifs illimités', 'Comptes formateurs, apprenants et entreprises illimités', 'Toutes les fonctions'],
    signatures: 10,
  },
]

export const FOUNDER_PLAN: Plan = {
  id: 'fondateur',
  name: 'Fondateur',
  who: 'Réservée aux 20 premiers abonnés.',
  year: 149,
  features: ['Tout ce que comprend l’offre Indépendant', 'Prix bloqué tant que dure l’abonnement'],
  signatures: 3,
}

export const findPlan = (id: unknown): Plan | undefined => [...PLANS, FOUNDER_PLAN].find((plan) => plan.id === id)

/** Set to true once Docusign runs in production: until then remote signatures have no legal value. */
export const SIGNATURE_LIVE = false

/** Date of the sales terms in force. Kept with each subscription as proof of what was accepted. */
export const TERMS_VERSION = '2027-01-01'

/** The amount is part of the key, so that a new amount gives a new price. */
export const priceKey = (plan: Plan, interval: BillingInterval) => `tadribe_${plan.id}_${interval}_${plan[interval]}`

/** Stripe takes nested parameters as a[b][0]=c. */
export function encodeForm(params: Record<string, unknown>): string {
  const out = new URLSearchParams()
  const add = (key: string, value: unknown) => {
    if (value === undefined || value === null) return
    if (typeof value === 'object') {
      for (const [child, nested] of Object.entries(value)) add(`${key}[${child}]`, nested)
    } else out.append(key, String(value))
  }
  for (const [key, value] of Object.entries(params)) add(key, value)
  return out.toString()
}

const MIN_TRIAL_MS = 48 * 3_600_000

/** Subscribing during the trial: the first payment waits for its end. Stripe refuses a trial shorter than 48 hours. */
export function trialEnd(trialEndsAt: string, now: number): number | undefined {
  const end = Date.parse(trialEndsAt)
  return end - now > MIN_TRIAL_MS + 3_600_000 ? Math.floor(end / 1000) : undefined
}

export interface StripeSubscription {
  id: string
  status: string
  created: number
  current_period_end?: number
  cancel_at?: number | null
  cancel_at_period_end?: boolean
  metadata?: Record<string, string>
  items: {
    data: {
      current_period_end?: number
      price: { lookup_key?: string | null; product: string; recurring?: { interval: string } | null }
    }[]
  }
}

const ACTIVE = ['active', 'trialing', 'past_due']

/** The subscription that counts: a running one, otherwise the latest that really started. */
export function pickSubscription(list: StripeSubscription[]): StripeSubscription | undefined {
  const started = list.filter((s) => !s.status.startsWith('incomplete')).sort((a, b) => b.created - a.created)
  return started.find((s) => ACTIVE.includes(s.status)) ?? started[0]
}

/** What the database keeps of a Stripe subscription. */
export function toRow(subscription: StripeSubscription) {
  const item = subscription.items.data[0]
  const end = item?.current_period_end ?? subscription.current_period_end
  const iso = (seconds?: number | null) => (seconds ? new Date(seconds * 1000).toISOString() : null)
  const plan = findPlan(item?.price.product.replace(/^tadribe_/, ''))
  return {
    plan: plan?.id ?? null,
    billing_interval: item?.price.recurring?.interval ?? null,
    status: subscription.status === 'past_due' ? 'impaye' : ACTIVE.includes(subscription.status) ? 'actif' : 'termine',
    current_period_end: iso(end),
    cancel_at: iso(subscription.cancel_at ?? (subscription.cancel_at_period_end ? end : null)),
    stripe_subscription_id: subscription.id,
  }
}
