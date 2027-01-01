import { http, HttpResponse } from 'msw'
import { server } from '@/test/msw-server'
import { SUPABASE_REST } from '@/test/msw-server'
import {
  encodeForm, findPlan, FOUNDER_PLAN, pickSubscription, PLANS, priceKey, toRow, trialEnd, type StripeSubscription,
} from '../../../supabase/functions/billing/plans'
import migration from '../../../supabase/migrations/060_subscriptions.sql?raw'
import { readAccess } from './access'
import { rowsToCsv } from './export-data'
import { checkPlan } from './use-billing'

const NOW = Date.parse('2027-01-10T12:00:00Z')
const subscription = (values: Partial<StripeSubscription> = {}): StripeSubscription => ({
  id: 'sub_1',
  status: 'active',
  created: 1,
  items: { data: [{ current_period_end: NOW / 1000, price: { product: 'tadribe_equipe', recurring: { interval: 'year' } } }] },
  ...values,
})

describe('plans', () => {
  it('keeps the agreed prices, and a year costs ten months', () => {
    expect(PLANS.map(({ month, year }) => [month, year])).toEqual([[29, 290], [59, 590]])
    expect(FOUNDER_PLAN).toMatchObject({ year: 149 })
    expect(FOUNDER_PLAN.month).toBeUndefined()
    expect(priceKey(FOUNDER_PLAN, 'year')).toBe('tadribe_fondateur_year_149')
  })

  it('announces the limits the database applies', () => {
    expect(migration).toContain(`WHEN s.plan = 'equipe' THEN ${findPlan('equipe')!.signatures}`)
    expect(migration).toContain(`ELSE ${findPlan('independant')!.signatures} END`)
    expect(FOUNDER_PLAN.signatures).toBe(findPlan('independant')!.signatures)
  })
})

describe('Stripe', () => {
  it('writes nested parameters and drops the empty ones', () => {
    const form = encodeForm({ a: { b: [{ c: 1 }] }, keys: ['x'], none: undefined, nil: null, yes: true })
    expect(decodeURIComponent(form)).toBe('a[b][0][c]=1&keys[0]=x&yes=true')
  })

  it('waits for the end of the trial, unless it is too close for Stripe', () => {
    expect(trialEnd('2027-01-20T12:00:00Z', NOW)).toBe(Date.parse('2027-01-20T12:00:00Z') / 1000)
    expect(trialEnd('2027-01-12T12:30:00Z', NOW)).toBeUndefined()
    expect(trialEnd('2026-12-01T00:00:00Z', NOW)).toBeUndefined()
  })

  it('keeps the running subscription, even when an older one is cancelled later', () => {
    const running = subscription({ id: 'sub_new', created: 2 })
    expect(pickSubscription([subscription({ status: 'canceled', created: 3 }), running])).toBe(running)
    expect(pickSubscription([subscription({ status: 'incomplete' })])).toBeUndefined()
  })

  it('stores the plan, the dates and the state', () => {
    expect(toRow(subscription())).toEqual({
      plan: 'equipe', billing_interval: 'year', status: 'actif', current_period_end: '2027-01-10T12:00:00.000Z',
      cancel_at: null, stripe_subscription_id: 'sub_1',
    })
    expect(toRow(subscription({ cancel_at_period_end: true })).cancel_at).toBe('2027-01-10T12:00:00.000Z')
    expect(['trialing', 'past_due', 'unpaid', 'canceled'].map((status) => toRow(subscription({ status })).status)).toEqual([
      'actif', 'impaye', 'termine', 'termine',
    ])
  })
})

it('reads the access like the database does', () => {
  const row = { status: 'essai', complimentary: false, trial_ends_at: '2027-01-12T00:00:00Z' }
  expect(readAccess(row, NOW)).toEqual({ kind: 'essai', daysLeft: 2 })
  expect(readAccess({ ...row, trial_ends_at: '2027-01-10T00:00:00Z' }, NOW)).toEqual({ kind: 'termine' })
  expect(readAccess({ ...row, status: 'termine' }, NOW).kind).toBe('essai')
  expect(readAccess({ ...row, status: 'impaye' }, NOW)).toEqual({ kind: 'impaye' })
  expect(readAccess({ ...row, complimentary: true }, NOW)).toEqual({ kind: 'offert' })
})

it('explains why a paid service is refused', async () => {
  const answer = (limits: object) =>
    server.use(http.post(`${SUPABASE_REST}/rpc/my_plan_limits`, () => HttpResponse.json(limits)))
  answer({ access: false, signatures_left: 0 })
  await expect(checkPlan()).rejects.toThrow('Votre accès complet est terminé')
  answer({ access: true, signatures_left: 0 })
  await expect(checkPlan('signature')).rejects.toThrow('signatures électroniques')
  await expect(checkPlan()).resolves.toBeUndefined()
  answer({ access: true, signatures_left: null })
  await expect(checkPlan('signature')).resolves.toBeUndefined()
})

it('exports lists and objects as text', () => {
  expect(rowsToCsv([{ id: 1, tags: ['a'], empty: null, ok: false }])).toBe('\uFEFFid;tags;empty;ok\r\n1;"[""a""]";;false\r\n')
})
