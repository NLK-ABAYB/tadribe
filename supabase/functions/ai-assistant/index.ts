// @ts-nocheck - Deno runtime, not Node
// Edge function: drafts written by Claude. A person always reviews them before anything is saved.
//   kind 'formation_sheet' / 'formation_program' (staff): answers with a draft.
//   kind 'survey_analysis' / 'complaint_help' / 'review_draft' (staff): reads the organization's own rows,
//     masks the names it knows and leaves out health information, then answers with a draft.
//   kind 'watch' (administrators, managers, database cron): searches in the background, fills watch_suggestions.
// Secrets: ANTHROPIC_API_KEY. Optional: AI_MONTHLY_BUDGET_USD (whole platform, 5 by default),
// AI_MONTHLY_CALLS (per organization, 200 by default).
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
import { complaintPrompt, mentionsHealth, redactor, reviewPrompt, surveyPrompt } from './quality.ts'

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
    const response = await client.messages
      .stream({
        model: MODEL,
        max_tokens: 32000,
        system: SYSTEM[kind],
        messages,
        output_config: {
          effort: 'medium',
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

/** A request that can't be answered, with the reason to show. */
class Refusal extends Error {}

/** Everyone whose name could appear in a comment written for this organization. */
async function knownPeople(organization) {
  const lists = await Promise.all(
    ['beneficiaries', 'trainers', 'profiles', 'contacts'].map(async (table) => {
      const people = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await admin
          .from(table)
          .select('first_name, last_name')
          .eq('organization_id', organization)
          .order('id')
          .range(from, from + 999)
        if (error) throw error
        people.push(...data)
        if (data.length < 1000) return people
      }
    }),
  )
  return lists.flat()
}

async function ownRow(table, columns, id, organization) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id))) throw new Refusal('Demande incomplète.')
  const { data, error } = await admin
    .from(table)
    .select(columns)
    .eq('id', id)
    .eq('organization_id', organization)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Refusal('Fiche introuvable.')
  return data
}

async function surveyInput(id, organization) {
  const survey = await ownRow(
    'evaluations',
    'eval_type, questions, evaluation_responses (answers, respondent_name), sessions:session_id (formations:formation_id (title))',
    id,
    organization,
  )
  if (!survey.eval_type.startsWith('satisfaction')) throw new Refusal('Seules les enquêtes de satisfaction s’analysent.')
  const respondents = survey.evaluation_responses.map((r) => ({ first_name: r.respondent_name, last_name: null }))
  const redact = redactor([...(await knownPeople(organization)), ...respondents])
  const input = surveyPrompt(survey, survey.sessions?.formations?.title ?? null, redact)
  if (!input) throw new Refusal('Cette enquête n’a pas encore de réponse à analyser.')
  return { prompt: input.prompt, extra: { excluded: input.excluded } }
}

async function complaintInput(id, organization) {
  const complaint = await ownRow(
    'complaints',
    'subject, description, category, severity, complainant_type, complainant_name',
    id,
    organization,
  )
  if (complaint.category === 'accessibilite' || mentionsHealth(`${complaint.subject} ${complaint.description}`)) {
    throw new Refusal('Cette réclamation touche à la santé ou au handicap : elle n’est pas envoyée à l’IA.')
  }
  return { prompt: complaintPrompt(complaint, redactor(await knownPeople(organization))) }
}

async function reviewInput(organization) {
  const now = new Date()
  const today = now.toISOString().slice(0, 10)
  const since = new Date(now.getTime() - 365 * 86_400_000).toISOString()
  const recent = (table, columns) =>
    admin.from(table).select(columns).eq('organization_id', organization).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(1000)
  const results = await Promise.all([
    recent('evaluations', 'eval_type, questions, evaluation_responses (answers)')
      .in('eval_type', ['satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'satisfaction_financeur']),
    recent('complaints', 'category, severity, status'),
    recent('improvement_actions', 'title, status, due_date, indicator_before, indicator_after'),
    recent('enrollments', 'status'),
    admin.from('quality_reviews').select('decisions').eq('organization_id', organization)
      .order('review_date', { ascending: false }).limit(1),
  ])
  for (const { error } of results) if (error) throw error
  const [surveys, complaints, actions, enrollments, reviews] = results.map((r) => r.data)
  const decisions = reviews[0]?.decisions
  const prompt = reviewPrompt(
    {
      surveys,
      complaints,
      actions,
      enrollments,
      previousDecisions: Array.isArray(decisions) ? decisions.map(String) : [],
    },
    today,
    redactor(await knownPeople(organization)),
  )
  if (!prompt) throw new Refusal('Il n’y a pas encore de résultats à analyser sur les douze derniers mois.')
  return { prompt }
}

/** What to ask Claude, read from the database for the quality drafts. */
async function draftInput(kind, body, organization) {
  if (!organization) throw new Refusal(REFUSALS.organization)
  if (kind === 'survey_analysis') return surveyInput(body.id, organization)
  if (kind === 'complaint_help') return complaintInput(body.id, organization)
  if (kind === 'review_draft') return reviewInput(organization)
  const prompt = formationPrompt(body.input)
  if (!prompt) throw new Refusal('Indiquez d’abord le titre de la formation.')
  return { prompt }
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

  let input = null
  if (kind !== 'watch') {
    try {
      input = await draftInput(kind, body, caller.organization_id)
    } catch (error) {
      if (error instanceof Refusal) return json(422, { error: error.message })
      console.error(kind, error)
      return json(500, { error: 'Les données n’ont pas pu être lues.' })
    }
  }

  const { data: run, error: runError } = await admin.rpc('start_ai_run', {
    p_kind: kind,
    p_organization: caller?.organization_id ?? null,
    p_user: caller?.id ?? null,
    p_monthly_calls: Number(Deno.env.get('AI_MONTHLY_CALLS')) || 200,
    p_monthly_budget: Number(Deno.env.get('AI_MONTHLY_BUDGET_USD')) || 5,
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
    const { answer } = await ask(kind, input.prompt, usage)
    await finish(run.id, usage)
    return json(200, { draft: answer, ...input.extra })
  } catch (error) {
    console.error(kind, error)
    await finish(run.id, usage, error)
    return json(502, { error: publicMessage(error) })
  }
})
