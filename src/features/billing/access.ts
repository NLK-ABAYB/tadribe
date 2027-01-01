import type { Subscription } from './use-billing'

const DAY_MS = 86_400_000

export type Access =
  | { kind: 'offert' | 'actif' | 'impaye' | 'termine' }
  | { kind: 'essai'; daysLeft: number }

/** Same rule as has_plan_access() in the database. */
export function readAccess(
  subscription: Pick<Subscription, 'status' | 'complimentary' | 'trial_ends_at'>,
  now = Date.now(),
): Access {
  if (subscription.status === 'actif' || subscription.status === 'impaye') return { kind: subscription.status }
  if (subscription.complimentary) return { kind: 'offert' }
  const left = Date.parse(subscription.trial_ends_at) - now
  return left > 0 ? { kind: 'essai', daysLeft: Math.ceil(left / DAY_MS) } : { kind: 'termine' }
}
