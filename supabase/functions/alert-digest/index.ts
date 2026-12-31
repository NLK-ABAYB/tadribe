// @ts-nocheck - Deno runtime
// Edge function: sends the alert summaries prepared by prepare_alert_emails() (migration 056).
// Called by the database cron only (x-cron-secret). Secrets: RESEND_API_KEY, RESEND_FROM. Optional: SITE_URL.
import { createClient } from 'npm:@supabase/supabase-js@2.56.0'
import { buildDigest } from './alerts.ts'

const SITE_URL = (Deno.env.get('SITE_URL') ?? 'https://tadribe.fr').replace(/\/+$/, '')
const MAX_PER_CALL = 150
// Resend refuses bursts.
const PAUSE_MS = 600
const admin = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
})

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** Returns the reason of a failure, or null once the email has left. */
async function send(row) {
  const message = buildDigest(row.profiles.first_name, row.alerts, SITE_URL)
  if (!message) return 'aucune alerte'
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Deno.env.get('RESEND_FROM') ?? 'Tadribe <onboarding@resend.dev>',
        to: [row.profiles.email],
        ...message,
      }),
    })
    if (response.ok) return null
    const answer = await response.json().catch(() => ({}))
    return answer.message ?? `HTTP ${response.status}`
  } catch {
    return 'le service d’envoi ne répond pas'
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  const { data: valid } = await admin.rpc('check_alert_cron_secret', { p_secret: req.headers.get('x-cron-secret') ?? '' })
  if (valid !== true) return json(401, { error: 'invalid secret' })
  if (!Deno.env.get('RESEND_API_KEY')) return json(503, { error: 'RESEND_API_KEY missing' })

  const { data: rows, error } = await admin
    .from('alert_emails')
    .select('id, alerts, profiles (first_name, email, is_active)')
    .eq('status', 'pending')
    .gte('sent_for', new Date().toISOString().slice(0, 10))
    .limit(MAX_PER_CALL)
  if (error) return json(500, { error: 'read failed' })

  let sent = 0
  for (const [i, row] of rows.entries()) {
    if (i > 0) await new Promise((resolve) => setTimeout(resolve, PAUSE_MS))
    const problem = row.profiles.is_active === false ? 'compte désactivé' : await send(row)
    await admin.from('alert_emails').update({ status: problem ? 'failed' : 'sent', error: problem }).eq('id', row.id)
    if (!problem) sent += 1
  }
  return json(200, { sent, failed: rows.length - sent })
})
