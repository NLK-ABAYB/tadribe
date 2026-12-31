// @ts-nocheck - Deno runtime, not Node
// Edge function: drafts written by Claude. A person always reviews them before anything is saved.
//   kind 'formation_sheet' / 'formation_program' (staff): answers with a draft.
//   kind 'watch' (administrators, managers, database cron): searches in the background, fills watch_suggestions.
// Secrets: ANTHROPIC_API_KEY. Optional: AI_MONTHLY_BUDGET_USD (whole platform, 20 by default),
// AI_MONTHLY_CALLS (per organization, 40 by default).
import { createClient } from 'npm:@supabase/supabase-js@2.56.0'
import Anthropic from 'npm:@anthropic-ai/sdk@1.25.0'
import {
  costOf,
  formationPrompt,
  keepSourced,
  MODEL,
  SCHEMAS,
  searchedUrls,
  SYSTEM,
  WATCH_DOMAINS,
  watchPrompt,
} from './prompts.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const REFUSALS = {
  budget: 'Le budget IA du mois est atteint. Il repart à zéro le 1er du mois.',
  quota: 'Votre organisme a atteint sa limite de propositions. Réessayez plus tard.',
  running: 'Une recherche est déjà en cours.',
  recent: 'Une recherche a déjà été faite récemment.',
  organization: 'Aucun organisme rattaché à votre compte.',
}

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
})

/** One question to Claude, resumed while the search tool pauses it. */
async function ask(kind, prompt, usage) {
  const client = new Anthropic({ maxRetries: 1 })
  const messages = [{ role: 'user', content: prompt }]
  const found = []
  let container
  for (let turn = 0; turn < 4; turn++) {
    const response = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system: SYSTEM[kind],
        messages,
        output_config: {
          effort: kind === 'watch' ? 'medium' : 'low',
          format: { type: 'json_schema', schema: SCHEMAS[kind] },
        },
        ...(kind === 'watch' && {
          tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 8, allowed_domains: WATCH_DOMAINS }],
        }),
        ...(container && { container }),
      })
      .finalMessage()
    usage.input += response.usage.input_tokens + (response.usage.cache_creation_input_tokens ?? 0) +
      (response.usage.cache_read_input_tokens ?? 0)
    usage.output += response.usage.output_tokens
    usage.searches += response.usage.server_tool_use?.web_search_requests ?? 0
    usage.cost += costOf(response.usage)
    found.push(...searchedUrls(response.content))

    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content })
      container = response.container?.id ?? container
      continue
    }
    if (response.stop_reason !== 'end_turn') throw new Error(`stop_reason ${response.stop_reason}`)
    const answer = response.content.findLast((block) => block.type === 'text')
    if (!answer) throw new Error('empty answer')
    return { answer: JSON.parse(answer.text), found }
  }
  throw new Error('still paused after 4 turns')
}

async function finish(id, usage, error) {
  const { error: failure } = await admin
    .from('ai_usage')
    .update({
      status: error ? 'failed' : 'done',
      input_tokens: usage.input,
      output_tokens: usage.output,
      web_searches: usage.searches,
      cost_usd: usage.cost,
      error: error ? String(error.message ?? error).slice(0, 500) : null,
      finished_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (failure) console.error('ai_usage not updated', failure.message)
}

function publicMessage(error) {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return 'La clé Anthropic est absente ou refusée. Vérifiez ANTHROPIC_API_KEY dans les secrets Supabase.'
  }
  if (error instanceof Anthropic.RateLimitError) return 'Le service IA est très demandé. Réessayez dans une minute.'
  return 'La proposition n’a pas pu être rédigée. Réessayez dans un instant.'
}

async function runWatch(id) {
  const usage = { input: 0, output: 0, searches: 0, cost: 0 }
  try {
    const { data: known, error: knownError } = await admin
      .from('watch_suggestions')
      .select('title, source_url')
      .order('created_at', { ascending: false })
      .limit(40)
    if (knownError) throw knownError
    const today = new Date().toISOString().slice(0, 10)
    const { answer, found } = await ask('watch', watchPrompt(today, known), usage)
    const items = keepSourced(answer.items, found, today)
    console.log(`watch: ${answer.items.length} proposed, ${items.length} kept, ${found.length} pages found`)
    if (answer.items.length > 0 && items.length === 0) throw new Error('no item with a verified source')
    if (items.length > 0) {
      const { error } = await admin
        .from('watch_suggestions')
        .upsert(items, { onConflict: 'source_url', ignoreDuplicates: true })
      if (error) throw error
    }
    await finish(id, usage)
  } catch (error) {
    console.error('watch failed', error)
    await finish(id, usage, error)
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  if (!Deno.env.get('ANTHROPIC_API_KEY')) return json(503, { error: 'La clé Anthropic n’est pas configurée.' })

  let body
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'invalid JSON body' })
  }
  const kind = body?.kind
  if (!Object.hasOwn(SCHEMAS, kind)) return json(400, { error: 'unknown kind' })

  let caller = null
  const cronSecret = req.headers.get('x-cron-secret')
  if (cronSecret) {
    const { data: valid } = await admin.rpc('check_ai_cron_secret', { p_secret: cronSecret })
    if (valid !== true) return json(401, { error: 'invalid secret' })
    // The database can also ask for a draft on behalf of an organization, to check the service
    if (kind !== 'watch') caller = { id: null, organization_id: body.organization_id ?? null }
  } else {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
    const { data: session } = await admin.auth.getUser(token)
    if (!session?.user) return json(401, { error: 'Session expirée, reconnectez-vous.' })
    const { data: profile } = await admin
      .from('profiles')
      .select('id, organization_id, role, is_active')
      .eq('id', session.user.id)
      .maybeSingle()
    const allowed = kind === 'watch' ? ['admin_of', 'gestionnaire'] : ['admin_of', 'gestionnaire', 'commercial']
    if (!profile?.organization_id || profile.is_active === false || !allowed.includes(profile.role)) {
      return json(403, { error: 'Votre rôle ne permet pas cette action.' })
    }
    caller = profile
  }

  const prompt = kind === 'watch' ? null : formationPrompt(body.input)
  if (kind !== 'watch' && !prompt) return json(400, { error: 'Indiquez d’abord le titre de la formation.' })

  const { data: run, error: runError } = await admin.rpc('start_ai_run', {
    p_kind: kind,
    p_organization: caller?.organization_id ?? null,
    p_user: caller?.id ?? null,
    p_monthly_calls: Number(Deno.env.get('AI_MONTHLY_CALLS')) || 40,
    p_monthly_budget: Number(Deno.env.get('AI_MONTHLY_BUDGET_USD')) || 20,
  })
  if (runError) {
    console.error('start_ai_run', runError.message)
    return json(500, { error: 'Le service IA ne répond pas.' })
  }
  if (run.refused) return json(429, { error: REFUSALS[run.refused] })

  if (kind === 'watch') {
    EdgeRuntime.waitUntil(runWatch(run.id))
    return json(202, { started: true })
  }

  const usage = { input: 0, output: 0, searches: 0, cost: 0 }
  try {
    const { answer } = await ask(kind, prompt, usage)
    await finish(run.id, usage)
    return json(200, { draft: answer })
  } catch (error) {
    console.error(kind, error)
    await finish(run.id, usage, error)
    return json(502, { error: publicMessage(error) })
  }
})
