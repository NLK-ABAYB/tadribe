// @ts-nocheck - Deno runtime
// Edge function: enrollment file (Qualiopi indicator 9).
//   GET  ?t=<token>&d=booklet|rules: public, redirects to a one-minute link to the document.
//   POST { enrollment_ids } from a staff member, or {} from the daily database cron:
//        emails each person the link to their enrollment page.
// Secrets: RESEND_API_KEY, RESEND_FROM. Optional: SITE_URL.
import { createClient } from 'npm:@supabase/supabase-js@2.56.0'
import { buildMessage, placeOf, toHtml } from './message.ts'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const MAX_PER_CALL = 50
// Resend refuses bursts.
const PAUSE_MS = 600

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')
const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://tadribe.fr').replace(/\/+$/, '')
const admin = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

function json(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
}

async function openDocument(url) {
  const token = url.searchParams.get('t') ?? ''
  const kind = url.searchParams.get('d') ?? ''
  const gone = () =>
    new Response('Ce document n’est plus disponible. Contactez votre organisme de formation.', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  if (!UUID.test(token)) return gone()
  const { data } = await admin.rpc('welcome_document', { p_token: token, p_kind: kind })
  if (!data?.length) return gone()
  const { data: link } = await admin.storage.from('documents').createSignedUrl(data[0].file_url, 60)
  if (!link) return gone()
  return new Response(null, { status: 302, headers: { Location: link.signedUrl, 'Cache-Control': 'no-store' } })
}

const COLUMNS = `
  id, organization_id,
  organizations (name, email),
  beneficiaries (first_name, last_name, email),
  enrollment_welcomes (token),
  sessions (
    start_date, end_date, is_remote,
    formations (title), locations (name, address), session_slots (slot_date, start_time)
  )`

/** Returns the reason of a failure, or null once the email has left. */
async function send(enrollment, settings, template, senderId) {
  const { beneficiaries: person, sessions: session, organizations: organization } = enrollment
  const token = enrollment.enrollment_welcomes?.token
  if (!person?.email?.trim()) return 'pas d’adresse email'
  const { data: open } = await admin.rpc('open_welcome', { p_token: token })
  if (!open) return 'inscription annulée ou session terminée'

  const firstTime = session.session_slots
    .filter((slot) => slot.slot_date === session.start_date && slot.start_time)
    .map((slot) => slot.start_time)
    .sort()[0]
  const { subject, body } = buildMessage(
    {
      firstName: person.first_name,
      lastName: person.last_name,
      formation: session.formations.title,
      organization: organization.name,
      startDate: session.start_date,
      endDate: session.end_date,
      startTime: firstTime ?? null,
      location: placeOf(session),
      link: `${SITE_URL}/inscription/${token}`,
    },
    template,
  )

  const { data: log, error: logError } = await admin
    .from('document_emails')
    .insert({
      organization_id: enrollment.organization_id,
      document_type: 'convocation',
      document_id: enrollment.id,
      to_email: person.email.trim(),
      subject,
      body,
      sent_by: senderId,
      status: 'sent',
      template_id: template?.id ?? null,
    })
    .select('id, tracking_id')
    .single()
  if (logError) return 'envoi non enregistré'

  let problem = null
  let messageId = null
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('RESEND_FROM') ?? 'Tadribe <onboarding@resend.dev>',
        to: [person.email.trim()],
        reply_to: organization.email || undefined,
        subject,
        html: toHtml(body, `${SUPABASE_URL}/functions/v1/email-track?t=${log.tracking_id}&k=open`),
      }),
    })
    const answer = await response.json().catch(() => ({}))
    messageId = answer.id ?? null
    if (!response.ok) problem = answer.message ?? `HTTP ${response.status}`
  } catch {
    problem = 'le service d’envoi ne répond pas'
  }
  if (problem) {
    await admin.from('document_emails').update({ status: 'failed', error_message: problem }).eq('id', log.id)
    return problem
  }

  const now = new Date().toISOString()
  const [, , saved] = await Promise.all([
    admin.from('document_emails').update({ resend_message_id: messageId }).eq('id', log.id),
    admin.from('enrollment_welcomes').update({ sent_at: now }).eq('enrollment_id', enrollment.id),
    admin
      .from('enrollments')
      .update({
        convocation_sent: true,
        convocation_date: now,
        ...(settings?.booklet_document_id ? { welcome_booklet_sent: true } : {}),
      })
      .eq('id', enrollment.id),
  ])
  if (saved.error) console.error('enrollment not updated', enrollment.id, saved.error.message)
  return null
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  if (req.method === 'GET') return openDocument(new URL(req.url))
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  if (!Deno.env.get('RESEND_API_KEY')) return json(503, { error: 'L’envoi d’emails n’est pas configuré.' })

  let ids
  let caller = null
  const cronSecret = req.headers.get('x-cron-secret')
  if (cronSecret) {
    const { data: valid } = await admin.rpc('check_welcome_cron_secret', { p_secret: cronSecret })
    if (valid !== true) return json(401, { error: 'invalid secret' })
    const { data } = await admin.rpc('due_welcomes', { p_limit: MAX_PER_CALL })
    ids = data ?? []
  } else {
    const token = (req.headers.get('authorization') ?? '').replace(/^Bearer /, '')
    const { data: session } = await admin.auth.getUser(token)
    if (!session?.user) return json(401, { error: 'Votre session a expiré.' })
    const { data: profile } = await admin
      .from('profiles')
      .select('id, organization_id, role, is_active')
      .eq('id', session.user.id)
      .single()
    if (
      !profile?.organization_id ||
      profile.is_active === false ||
      !['admin_of', 'gestionnaire', 'commercial'].includes(profile.role)
    ) {
      return json(403, { error: 'Seule l’équipe peut envoyer un dossier d’inscription.' })
    }
    caller = profile
    const body = await req.json().catch(() => null)
    ids = body?.enrollment_ids
    if (!Array.isArray(ids) || !ids.length || ids.length > MAX_PER_CALL || !ids.every((id) => UUID.test(id))) {
      return json(400, { error: `Choisissez entre 1 et ${MAX_PER_CALL} inscriptions.` })
    }
  }
  if (!ids.length) return json(200, { sent: 0, failed: [] })

  let query = admin.from('enrollments').select(COLUMNS).in('id', ids)
  if (caller) query = query.eq('organization_id', caller.organization_id)
  const { data: enrollments, error } = await query
  if (error) return json(500, { error: 'Les inscriptions n’ont pas pu être lues.' })

  const organizations = [...new Set(enrollments.map((e) => e.organization_id))]
  const [{ data: settings }, { data: templates }] = await Promise.all([
    admin.from('onboarding_settings').select('organization_id, booklet_document_id').in('organization_id', organizations),
    admin
      .from('email_templates')
      .select('id, organization_id, subject, body')
      .eq('document_type', 'convocation')
      .eq('is_default', true)
      .in('organization_id', organizations),
  ])

  let sent = 0
  const failed = []
  for (const [i, enrollment] of enrollments.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    const own = (row) => row.organization_id === enrollment.organization_id
    const problem = await send(enrollment, settings?.find(own), templates?.find(own) ?? null, caller?.id ?? null)
    if (problem) {
      const person = enrollment.beneficiaries
      failed.push({ name: `${person?.first_name ?? ''} ${person?.last_name ?? ''}`.trim(), reason: problem })
    } else sent += 1
  }
  // The cron stores its answer in the database logs: no name there.
  return json(200, { sent, failed: caller ? failed : failed.length })
})
