// @ts-nocheck - Deno runtime
// Edge function: emails the link of a satisfaction survey (Qualiopi indicators 30 and 33).
//   POST { evaluation_id, recipient_ids, reminder } from a staff member, or {} from the daily database cron.
// Secrets: RESEND_API_KEY, RESEND_FROM. Optional: SITE_URL.
import { createClient } from 'npm:@supabase/supabase-js@2.56.0'
import { buildSurveyMail, toHtml } from './message.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const MAX_PER_CALL = 50
// Resend refuses bursts.
const PAUSE_MS = 600

const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://tadribe.fr').replace(/\/+$/, '')
const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
})

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

const idOf = (recipient) => recipient.beneficiary_id ?? recipient.company_id

/** Returns null once the email has left, or { reason, stop } when it has not. */
async function send(survey, recipient, reminder) {
  if (!recipient.email) return { reason: 'pas d’adresse email' }
  if (reminder && (!recipient.sent_at || recipient.reminded_at)) return { reason: 'déjà relancé, ou jamais invité' }

  // Recorded first: if this function stops halfway, nobody receives the same email twice.
  const now = new Date().toISOString()
  const row = {
    organization_id: survey.organization_id,
    evaluation_id: survey.id,
    beneficiary_id: recipient.beneficiary_id,
    company_id: recipient.company_id,
    to_email: recipient.email,
    sent_at: reminder ? recipient.sent_at : now,
    reminded_at: reminder ? now : recipient.reminded_at,
    failures: 0,
    last_error: null,
  }
  const save = (values) =>
    admin.from('survey_invitations').upsert(values, { onConflict: 'evaluation_id,beneficiary_id,company_id' })
  const { error } = await save(row)
  if (error) return { reason: 'envoi non enregistré' }

  const link = `${SITE_URL}/satisfaction/${survey.public_token}`
  const { subject, body } = buildSurveyMail({
    type: survey.eval_type,
    firstName: recipient.first_name,
    formation: survey.sessions.formations.title,
    organization: survey.organizations.name,
    link,
    reminder,
  })
  let problem = null
  let stop = false
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('RESEND_FROM') ?? 'Tadribe <onboarding@resend.dev>',
        to: [recipient.email],
        reply_to: survey.organizations.email || undefined,
        subject,
        html: toHtml(body, link),
      }),
    })
    if (!response.ok) {
      const answer = await response.json().catch(() => ({}))
      stop = response.status === 429
      problem = stop ? 'limite d’envoi atteinte, réessayez plus tard' : (answer.message ?? `HTTP ${response.status}`)
    }
  } catch {
    problem = 'le service d’envoi ne répond pas'
  }
  if (!problem) return null

  await save({
    ...row,
    sent_at: recipient.sent_at,
    reminded_at: recipient.reminded_at,
    // The sending limit says nothing about this address.
    failures: recipient.failures + (stop ? 0 : 1),
    last_error: problem,
  })
  return { reason: problem, stop }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  if (!Deno.env.get('RESEND_API_KEY')) return json(503, { error: 'L’envoi d’emails n’est pas configuré.' })

  let jobs
  let caller = null
  const cronSecret = req.headers.get('x-cron-secret')
  if (cronSecret) {
    const { data: valid } = await admin.rpc('check_welcome_cron_secret', { p_secret: cronSecret })
    if (valid !== true) return json(401, { error: 'invalid secret' })
    const { data, error } = await admin.rpc('due_survey_emails', { p_limit: MAX_PER_CALL })
    if (error) return json(500, { error: 'due surveys not read' })
    jobs = data
  } else {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
    const { data: session } = await admin.auth.getUser(token)
    if (!session?.user) return json(401, { error: 'Votre session a expiré.' })
    const { data: profile } = await admin
      .from('profiles')
      .select('organization_id, role, is_active')
      .eq('id', session.user.id)
      .single()
    if (
      !profile?.organization_id ||
      profile.is_active === false ||
      !['admin_of', 'gestionnaire', 'commercial'].includes(profile.role)
    ) {
      return json(403, { error: 'Seule l’équipe peut envoyer un questionnaire.' })
    }
    caller = profile
    const body = await req.json().catch(() => null)
    const ids = body?.recipient_ids
    if (
      !UUID.test(body?.evaluation_id ?? '') ||
      !Array.isArray(ids) || !ids.length || ids.length > MAX_PER_CALL || !ids.every((id) => UUID.test(id))
    ) {
      return json(400, { error: `Choisissez entre 1 et ${MAX_PER_CALL} destinataires.` })
    }
    jobs = [...new Set(ids)].map((id) => ({
      evaluation_id: body.evaluation_id,
      recipient_id: id,
      reminder: body.reminder === true,
    }))
  }
  if (!jobs.length) return json(200, { sent: 0, failed: caller ? [] : 0 })

  const surveyIds = [...new Set(jobs.map((job) => job.evaluation_id))]
  let query = admin
    .from('evaluations')
    .select('id, organization_id, eval_type, public_token, deadline_date, organizations (name, email), sessions!inner (formations!inner (title))')
    .in('id', surveyIds)
    .eq('is_active', true)
    .neq('questions', '[]')
  if (caller) query = query.eq('organization_id', caller.organization_id)
  const { data: surveys, error } = await query
  if (error) return json(500, { error: 'Le questionnaire n’a pas pu être lu.' })
  const today = new Date().toISOString().slice(0, 10)
  const open = surveys.filter((survey) => !survey.deadline_date || survey.deadline_date >= today)
  if (caller && !open.length) return json(409, { error: 'Ce questionnaire est fermé ou n’a pas de question.' })

  let sent = 0
  let stopped = false
  let first = true
  const failed = []
  for (const survey of open) {
    if (stopped) break
    const { data: recipients } = await admin.rpc('survey_recipients', { p_evaluation: survey.id })
    for (const job of jobs.filter((j) => j.evaluation_id === survey.id)) {
      const recipient = recipients?.find((r) => idOf(r) === job.recipient_id)
      if (!recipient) continue
      if (!first) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
      first = false
      const problem = await send(survey, recipient, job.reminder)
      if (!problem) sent += 1
      else {
        failed.push({ name: recipient.name, reason: problem.reason })
        if (problem.stop) {
          stopped = true
          break
        }
      }
    }
  }
  // The cron stores its answer in the database logs: no name there.
  return json(200, { sent, failed: caller ? failed : failed.length })
})
