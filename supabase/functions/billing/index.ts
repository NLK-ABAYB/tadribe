// @ts-nocheck - Deno runtime, not Node
// Subscriptions through Stripe: payment page, customer portal, and the calls Stripe makes (?hook=1).
// A call from Stripe is never believed: it only says which customer to read again.
// Secret: STRIPE_SECRET_KEY. Products, prices, portal settings and webhook are created by this function.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0'
import { encodeForm, findPlan, pickSubscription, PLANS, priceKey, TERMS_VERSION, toRow, trialEnd } from './plans.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const supabaseUrl = Deno.env.get('SUPABASE_URL')
const siteUrl = (Deno.env.get('SITE_URL') ?? Deno.env.get('APP_URL') ?? 'https://tadribe.fr').replace(/\/$/, '')
const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

const INVOICE_FOOTER =
  'Nabil Lazrak EI, SIREN 888 868 288, 32 avenue de Montréal, 54280 Seichamps. TVA non applicable, art. 293 B du CGI. ' +
  'Pas d’escompte pour paiement anticipé. En cas de retard : pénalités au taux de la BCE majoré de 10 points et indemnité forfaitaire de 40 € pour frais de recouvrement.'

class Refusal extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

class StripeError extends Error {
  constructor(status, error) {
    super(error?.message ?? `HTTP ${status}`)
    this.status = status
    this.code = error?.code
  }
}

async function stripe(method, path, params = {}, idempotencyKey) {
  const key = Deno.env.get('STRIPE_SECRET_KEY')?.trim()
  if (!key) throw new Refusal(503, 'Le paiement en ligne n’est pas encore ouvert. Votre accès continue jusqu’à la fin de l’essai.')
  const form = encodeForm(params)
  const response = await fetch(`https://api.stripe.com/v1/${path}${method === 'GET' && form ? `?${form}` : ''}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      'Stripe-Version': '2025-08-27.basil',
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
    },
    body: method === 'GET' ? undefined : form,
  })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body) throw new StripeError(response.status, body?.error)
  return body
}

function must({ data, error }) {
  if (error) throw error
  return data
}

async function ensurePrice(plan, interval) {
  const key = priceKey(plan, interval)
  const found = await stripe('GET', 'prices', { lookup_keys: [key], active: true, limit: 1 })
  if (found.data[0]) return found.data[0].id
  const product = `tadribe_${plan.id}`
  try {
    await stripe('POST', 'products', { id: product, name: `Tadribe ${plan.name}` })
  } catch (failure) {
    if (failure.code !== 'resource_already_exists') throw failure
  }
  const price = await stripe('POST', 'prices', {
    product,
    currency: 'eur',
    unit_amount: plan[interval] * 100,
    recurring: { interval },
    lookup_key: key,
  })
  return price.id
}

async function ensureWebhook() {
  const url = `${supabaseUrl}/functions/v1/billing?hook=1`
  const { data } = await stripe('GET', 'webhook_endpoints', { limit: 100 })
  if (data.some((endpoint) => endpoint.url === url && endpoint.status === 'enabled')) return
  await stripe('POST', 'webhook_endpoints', {
    url,
    description: 'Tadribe : suivi des abonnements',
    enabled_events: ['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'],
  })
}

async function ensurePortal() {
  const version = PLANS.flatMap((plan) => [priceKey(plan, 'month'), priceKey(plan, 'year')]).join(',')
  const { data } = await stripe('GET', 'billing_portal/configurations', { active: true, limit: 100 })
  const found = data.find((configuration) => configuration.metadata?.tadribe === version)
  if (found) return found.id
  const products = []
  for (const plan of PLANS) {
    const prices = [await ensurePrice(plan, 'month'), await ensurePrice(plan, 'year')]
    products.push({ product: `tadribe_${plan.id}`, prices })
  }
  const configuration = await stripe('POST', 'billing_portal/configurations', {
    metadata: { tadribe: version },
    business_profile: {
      privacy_policy_url: `${siteUrl}/confidentialite`,
      terms_of_service_url: `${siteUrl}/conditions-de-vente`,
    },
    features: {
      customer_update: { enabled: true, allowed_updates: ['email', 'name', 'address'] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: 'at_period_end' },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ['price'],
        proration_behavior: 'always_invoice',
        products,
      },
    },
  })
  return configuration.id
}

const findRow = async (organizationId) =>
  must(await admin.from('subscriptions').select('*').eq('organization_id', organizationId).single())

const save = async (organizationId, changes) =>
  must(
    await admin
      .from('subscriptions')
      .update({ ...changes, updated_at: new Date().toISOString() })
      .eq('organization_id', organizationId),
  )

/** Reads the customer's subscriptions again and stores the one that counts. Safe to call several times. */
async function sync(row) {
  if (!row.stripe_customer_id) return
  const { data } = await stripe('GET', 'subscriptions', { customer: row.stripe_customer_id, status: 'all', limit: 100 })
  const subscription = pickSubscription(data)
  if (subscription) await save(row.organization_id, toRow(subscription))
}

async function ensureCustomer(row, caller) {
  if (row.stripe_customer_id) {
    try {
      const customer = await stripe('GET', `customers/${row.stripe_customer_id}`)
      if (!customer.deleted) return customer.id
    } catch (failure) {
      // A customer made with the test key does not exist for the live key.
      if (failure.code !== 'resource_missing') throw failure
    }
  }
  const organization = must(
    await admin.from('organizations').select('name, siret, address').eq('id', row.organization_id).single(),
  )
  const address = organization.address ?? {}
  const customer = await stripe('POST', 'customers', {
    name: organization.name,
    email: caller.email,
    preferred_locales: ['fr'],
    address: { line1: address.street, postal_code: address.postal_code, city: address.city, country: 'FR' },
    metadata: { organization_id: row.organization_id },
    invoice_settings: {
      footer: INVOICE_FOOTER,
      custom_fields: organization.siret ? [{ name: 'SIRET', value: organization.siret }] : undefined,
    },
  })
  await save(row.organization_id, { stripe_customer_id: customer.id, stripe_subscription_id: null })
  return customer.id
}

async function checkout(body, caller) {
  const plan = findPlan(body.plan)
  const interval = body.interval
  if (!plan || !['month', 'year'].includes(interval) || !plan[interval]) throw new Refusal(400, 'Offre inconnue')
  if (body.accept_terms !== true) throw new Refusal(400, 'Acceptez d’abord les conditions de vente')

  const organizationId = caller.organization_id
  await sync(await findRow(organizationId))
  const row = await findRow(organizationId)
  if (['actif', 'impaye'].includes(row.status)) {
    throw new Refusal(409, 'Vous avez déjà un abonnement. Modifiez-le depuis « Gérer mon abonnement ».')
  }
  if (plan.id === 'fondateur' && must(await admin.rpc('founder_places_left')) <= 0) {
    throw new Refusal(409, 'Les 20 places de l’offre Fondateur sont prises')
  }
  if (plan.id !== 'equipe' && !row.complimentary) {
    const { count, error } = await admin
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)
      .in('role', ['admin_of', 'gestionnaire', 'commercial'])
      .not('is_active', 'is', false)
    if (error) throw error
    if (count > 1) {
      throw new Refusal(409, `Votre organisme a ${count} comptes administratifs. Choisissez l’offre Équipe, ou désactivez-en dans les Paramètres.`)
    }
  }

  const price = await ensurePrice(plan, interval)
  await ensureWebhook()
  const customer = await ensureCustomer(row, caller)

  // A page left open in another tab could otherwise start a second subscription.
  const open = await stripe('GET', 'checkout/sessions', { customer, status: 'open', limit: 100 })
  for (const session of open.data) await stripe('POST', `checkout/sessions/${session.id}/expire`)

  await save(organizationId, {
    terms_version: TERMS_VERSION,
    terms_accepted_at: new Date().toISOString(),
    terms_accepted_by: caller.id,
  })
  const session = await stripe('POST', 'checkout/sessions', {
    mode: 'subscription',
    customer,
    locale: 'fr',
    line_items: [{ price, quantity: 1 }],
    billing_address_collection: 'required',
    customer_update: { address: 'auto', name: 'auto' },
    subscription_data: {
      trial_end: trialEnd(row.trial_ends_at, Date.now()),
      metadata: { organization_id: organizationId },
    },
    success_url: `${siteUrl}/dashboard/abonnement?paiement=ok`,
    cancel_url: `${siteUrl}/dashboard/abonnement`,
  })
  return { url: session.url }
}

async function portal(caller) {
  const row = await findRow(caller.organization_id)
  if (!row.stripe_customer_id) throw new Refusal(404, 'Vous n’avez pas encore d’abonnement')
  const session = await stripe('POST', 'billing_portal/sessions', {
    customer: row.stripe_customer_id,
    configuration: await ensurePortal(),
    locale: 'fr',
    return_url: `${siteUrl}/dashboard/abonnement?paiement=retour`,
  })
  return { url: session.url }
}

async function handleHook(req) {
  const event = await req.json().catch(() => null)
  const customer = event?.data?.object?.customer
  if (typeof customer !== 'string' || !/^cus_\w{1,64}$/.test(customer)) return json(200, { ignored: true })
  const row = must(await admin.from('subscriptions').select('*').eq('stripe_customer_id', customer).maybeSingle())
  if (row) await sync(row)
  return json(200, { ok: true })
}

async function handleAdmin(req) {
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw new Refusal(401, 'Session expirée, reconnectez-vous')
  const caller = must(
    await admin.from('profiles').select('id, email, role, is_active, organization_id').eq('id', data.user.id).maybeSingle(),
  )
  if (!caller?.organization_id || caller.is_active === false || caller.role !== 'admin_of') {
    throw new Refusal(403, 'Seul l’administrateur peut gérer l’abonnement')
  }
  caller.email = data.user.email ?? caller.email
  const body = await req.json().catch(() => ({}))
  if (body.action === 'checkout') return json(200, await checkout(body, caller))
  if (body.action === 'portal') return json(200, await portal(caller))
  if (body.action === 'sync') {
    await sync(await findRow(caller.organization_id))
    return json(200, { ok: true })
  }
  throw new Refusal(400, 'Demande inconnue')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  try {
    return new URL(req.url).searchParams.has('hook') ? await handleHook(req) : await handleAdmin(req)
  } catch (failure) {
    if (failure instanceof Refusal) return json(failure.status, { error: failure.message })
    console.error('billing', failure.code ?? '', failure.message)
    return json(500, { error: 'Le service de paiement n’a pas répondu. Réessayez dans quelques minutes.' })
  }
})
