// @ts-nocheck - Deno runtime
// Edge function: send a document by email via Resend, attaching the PDF blob.
// Expects the caller to include the already-generated PDF as base64 in the payload,
// since regenerating react-pdf on Deno adds significant cold-start time.
//
// Supports optional `template_id` + `variables` for server-side interpolation,
// and injects a per-email tracking pixel + rewrites outbound links so the
// email-track function can record opens and clicks.
//
// Secrets required: RESEND_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
// Optional: RESEND_FROM, EMAIL_TRACKING_BASE (defaults to SUPABASE_URL/functions/v1/email-track).
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0'

type DocType = 'devis' | 'convention' | 'facture' | 'certificat' | 'convocation' | 'emargement'

interface EmailBody {
  document_type: DocType
  document_id: string
  to: string
  cc?: string
  subject: string
  body: string
  pdf_base64: string
  pdf_filename: string
  template_id?: string
  variables?: Record<string, unknown>
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
function htmlEscape(s: string): string {
  return s.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c)
}

const VAR_RE = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g
function resolvePath(vars: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.')
  let node: unknown = vars
  for (const part of parts) {
    if (node == null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return node
}
function renderTemplate(source: string, vars: Record<string, unknown>): string {
  return source.replace(VAR_RE, (_match, path: string) => {
    const resolved = resolvePath(vars, path)
    if (resolved == null) return ''
    if (typeof resolved === 'string') return htmlEscape(resolved)
    return htmlEscape(String(resolved))
  })
}
/** Same as renderTemplate, but for the subject line (no HTML escaping). */
function renderSubject(source: string, vars: Record<string, unknown>): string {
  return source.replace(VAR_RE, (_match, path: string) => {
    const resolved = resolvePath(vars, path)
    if (resolved == null) return ''
    return String(resolved)
  })
}

/**
 * Rewrites `href="http(s)://..."` in the body to go through the tracking
 * endpoint. Non-http schemes (mailto:, tel:, javascript:, data:) are
 * left alone. Returns the rewritten HTML.
 */
function rewriteLinks(html: string, trackingBase: string, trackingId: string): string {
  return html.replace(/href="(https?:\/\/[^"]+)"/g, (_match, url: string) => {
    const wrapped = `${trackingBase}?t=${trackingId}&k=click&u=${encodeURIComponent(url)}`
    return `href="${wrapped}"`
  })
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const fromEmail = Deno.env.get('RESEND_FROM') ?? 'Tadribe <onboarding@resend.dev>'
  const trackingBase = Deno.env.get('EMAIL_TRACKING_BASE') ?? `${supabaseUrl}/functions/v1/email-track`

  if (!resendKey) return json(500, { error: 'RESEND_API_KEY not configured' })

  const authHeader = req.headers.get('authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) return json(401, { error: 'missing bearer token' })
  const token = authHeader.replace('Bearer ', '')

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const { data: userData, error: userErr } = await admin.auth.getUser(token)
  if (userErr || !userData.user) return json(401, { error: 'invalid session' })

  const { data: caller, error: callerErr } = await admin
    .from('profiles')
    .select('id, organization_id, role')
    .eq('id', userData.user.id)
    .single()
  if (callerErr || !caller || !caller.organization_id) {
    return json(403, { error: 'caller has no organization' })
  }
  if (!['admin_of', 'gestionnaire', 'commercial'].includes(caller.role)) {
    return json(403, { error: 'only staff can send documents' })
  }

  let payload: EmailBody
  try {
    payload = (await req.json()) as EmailBody
  } catch {
    return json(400, { error: 'invalid JSON body' })
  }
  if (!payload.to || !payload.pdf_base64 || !payload.document_type || !payload.document_id) {
    return json(400, { error: 'missing required fields' })
  }

  let subject = payload.subject
  let body = payload.body
  let templateIdForLog: string | null = null

  // If a template id is provided, load it and interpolate with the variables map.
  if (payload.template_id) {
    const { data: tpl, error: tplErr } = await admin
      .from('email_templates')
      .select('id, subject, body, organization_id')
      .eq('id', payload.template_id)
      .single()
    if (tplErr || !tpl) return json(400, { error: 'template not found' })
    if (tpl.organization_id !== caller.organization_id) {
      return json(403, { error: 'template belongs to another organization' })
    }
    const vars = payload.variables ?? {}
    subject = renderSubject(tpl.subject, vars)
    body = renderTemplate(tpl.body, vars)
    templateIdForLog = tpl.id
  }

  if (!subject.trim()) return json(400, { error: 'subject is empty after rendering' })

  // Insert the email row first so we can pick up its tracking_id for the pixel.
  const { data: emailRow, error: emailInsertErr } = await admin
    .from('document_emails')
    .insert({
      organization_id: caller.organization_id,
      document_type: payload.document_type,
      document_id: payload.document_id,
      to_email: payload.to,
      cc_email: payload.cc ?? null,
      subject,
      body,
      sent_by: caller.id,
      status: 'sent', // optimistic; we'll flip to 'failed' below if the send fails
      template_id: templateIdForLog,
    })
    .select('id, tracking_id')
    .single()

  if (emailInsertErr || !emailRow) {
    return json(500, { error: emailInsertErr?.message ?? 'cannot log email' })
  }

  // Rewrite HTML: escape raw text, replace newlines with <br/>, then inject
  // the tracking pixel at the end. If the body already contained HTML we
  // still escape it — this is a conservative choice; richer templates can
  // ship later as an opt-in.
  const bodyHtml = body
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\n/g, '<br/>')
  const linkedHtml = rewriteLinks(bodyHtml, trackingBase, emailRow.tracking_id)
  const trackingPixel = `<img src="${trackingBase}?t=${emailRow.tracking_id}&k=open" width="1" height="1" alt="" style="display:none" />`
  const finalHtml = `<div style="font-family:sans-serif;line-height:1.5">${linkedHtml}${trackingPixel}</div>`

  const resendRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [payload.to],
      cc: payload.cc ? [payload.cc] : undefined,
      subject,
      html: finalHtml,
      attachments: [
        {
          filename: payload.pdf_filename,
          content: payload.pdf_base64,
        },
      ],
    }),
  })

  const resendData = await resendRes.json().catch(() => ({}))
  const ok = resendRes.ok
  const resendId = resendData?.id ?? null
  const errorMessage = ok ? null : resendData?.message ?? `HTTP ${resendRes.status}`

  // Flip the status to failed if Resend rejected the send.
  if (!ok) {
    await admin
      .from('document_emails')
      .update({ status: 'failed', error_message: errorMessage })
      .eq('id', emailRow.id)
  } else {
    await admin
      .from('document_emails')
      .update({ resend_message_id: resendId })
      .eq('id', emailRow.id)
  }

  // Side effects on the target entity (unchanged).
  if (ok) {
    try {
      if (payload.document_type === 'devis') {
        await admin.from('quotes').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', payload.document_id)
      } else if (payload.document_type === 'convention') {
        await admin.from('conventions').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', payload.document_id)
      } else if (payload.document_type === 'facture') {
        await admin.from('invoices').update({ status: 'envoyee' })
          .eq('id', payload.document_id)
          .in('status', ['brouillon', 'emise'])
      } else if (payload.document_type === 'convocation') {
        await admin.from('enrollments').update({ convocation_date: new Date().toISOString().slice(0, 10) }).eq('id', payload.document_id)
      }
    } catch {
      // non-fatal
    }
  }

  if (!ok) return json(500, { error: errorMessage ?? 'send failed' })
  return json(200, { ok: true, resend_id: resendId, tracking_id: emailRow.tracking_id })
})
