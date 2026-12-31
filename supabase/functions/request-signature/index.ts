// @ts-nocheck - Deno runtime
// Electronic signature of quotes, conventions and contracts with individuals through Docusign.
//
// Staff calls (session token required), JSON body:
//   { action: 'send', document_type: 'devis'|'convention'|'contrat', document_id, document_name, pdf_base64, signatories }
//   { action: 'sync',   request_id }   refreshes the status from Docusign
//   { action: 'cancel', request_id }   voids the envelope
// Docusign calls ?hook=1 without a token. Its message is never trusted: it only says which
// envelope to read again from the Docusign API.
//
// Secrets: DOCUSIGN_INTEGRATION_KEY, DOCUSIGN_USER_ID, DOCUSIGN_PRIVATE_KEY,
//   DOCUSIGN_ENV ("production", otherwise the test environment), DOCUSIGN_ACCOUNT_ID (optional).
import { createClient } from 'npm:@supabase/supabase-js@2.56.0'
import { getDocumentProxy } from 'npm:unpdf@2.2.3'
import {
  DocusignError,
  downloadSigned,
  getEnvelopeState,
  locateMarks,
  openSession,
  sendEnvelope,
  voidEnvelope,
} from './docusign.ts'
import { withdrawalDeadline } from './withdrawal.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

const supabaseUrl = Deno.env.get('SUPABASE_URL')
const admin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
})

const TABLES = { devis: 'quotes', convention: 'conventions', contrat: 'training_contracts' }
const OPEN = ['draft', 'pending', 'in_progress']
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function readConfig() {
  const integrationKey = Deno.env.get('DOCUSIGN_INTEGRATION_KEY')
  const userId = Deno.env.get('DOCUSIGN_USER_ID')
  const privateKey = Deno.env.get('DOCUSIGN_PRIVATE_KEY')
  if (!integrationKey || !userId || !privateKey) {
    throw new DocusignError('not_configured', 'La signature électronique n’est pas encore configurée')
  }
  return {
    integrationKey,
    userId,
    privateKey,
    accountId: Deno.env.get('DOCUSIGN_ACCOUNT_ID') || undefined,
    production: Deno.env.get('DOCUSIGN_ENV') === 'production',
  }
}

function must({ data, error }) {
  if (error) throw error
  return data
}

async function sha256(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function readPages(bytes) {
  // pdf.js empties the array it receives
  const pdf = await getDocumentProxy(bytes.slice())
  const pages = []
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number)
    pages.push({ height: page.view[3] - page.view[1], items: (await page.getTextContent()).items.filter((i) => i.str) })
  }
  return pages
}

async function send(caller, body) {
  const table = TABLES[body.document_type]
  const signatories = Array.isArray(body.signatories)
    ? body.signatories.map((s) => ({
        first_name: String(s.first_name ?? '').trim(),
        last_name: String(s.last_name ?? '').trim(),
        email: String(s.email ?? '').trim(),
        party: s.party === 'organisme' ? 'organisme' : 'client',
        status: 'pending',
        signed_at: null,
      }))
    : []
  const parties = signatories.map((s) => s.party)
  if (
    !table ||
    !body.document_id ||
    !body.document_name ||
    !body.pdf_base64 ||
    !parties.includes('client') ||
    new Set(parties).size !== parties.length ||
    signatories.some((s) => !s.last_name || !EMAIL.test(s.email))
  ) {
    return json(400, { error: 'Demande de signature incomplète' })
  }

  let bytes
  let spots
  try {
    bytes = Uint8Array.from(atob(body.pdf_base64), (c) => c.charCodeAt(0))
    spots = locateMarks(await readPages(bytes))
  } catch (failure) {
    console.error(failure)
    return json(400, { error: 'Document illisible' })
  }
  if (parties.some((party) => !spots[`sig_${party}`])) {
    return json(400, { error: 'Le document ne prévoit pas d’emplacement pour la signature' })
  }

  const document = must(
    await admin
      .from(table)
      .select(
        table === 'training_contracts'
          ? 'id, signed_remotely, organizations(name), enrollments(status, convention_signed)'
          : 'id, status, organizations(name)',
      )
      .eq('id', body.document_id)
      .eq('organization_id', caller.organization_id)
      .maybeSingle(),
  )
  if (!document) return json(404, { error: 'Document introuvable' })
  if (table === 'training_contracts') {
    if (document.enrollments.convention_signed) return json(409, { error: 'Ce contrat est déjà signé' })
    if (['annule', 'abandonne'].includes(document.enrollments.status)) return json(409, { error: 'Inscription annulée' })
    // The contract states the withdrawal period, longer for a remote signature.
    if (!document.signed_remotely) return json(409, { error: 'Ce contrat prévoit une signature dans vos locaux' })
  }

  const open = must(
    await admin
      .from('signature_requests')
      .select('id')
      .eq('document_type', body.document_type)
      .eq('document_id', body.document_id)
      .in('status', OPEN)
      .limit(1),
  )
  if (open.length > 0) return json(409, { error: 'Une demande de signature est déjà en cours' })

  const session = await openSession(readConfig())

  // The unique index on open requests refuses a second one started at the same time.
  const { data: request, error } = await admin
    .from('signature_requests')
    .insert({
      organization_id: caller.organization_id,
      document_type: body.document_type,
      document_id: body.document_id,
      document_name: String(body.document_name).slice(0, 80),
      document_hash: await sha256(bytes),
      provider: 'docusign',
      status: 'draft',
      signatories,
      created_by: caller.id,
    })
    .select()
    .single()
  if (error?.code === '23505') return json(409, { error: 'Une demande de signature est déjà en cours' })
  if (error) throw error

  let envelopeId
  try {
    envelopeId = await sendEnvelope(session, {
      documentName: request.document_name,
      organizationName: document.organizations?.name ?? '',
      pdfBase64: body.pdf_base64,
      signatories,
      spots,
      webhookUrl: `${supabaseUrl}/functions/v1/request-signature?hook=1`,
    })
  } catch (failure) {
    await admin
      .from('signature_requests')
      .update({ status: 'error', decline_reason: failure.message, last_event_at: new Date().toISOString() })
      .eq('id', request.id)
    throw failure
  }

  const now = new Date().toISOString()
  must(
    await admin
      .from('signature_requests')
      .update({ status: 'pending', provider_request_id: envelopeId, last_event_at: now })
      .eq('id', request.id),
  )
  if (document.status === 'draft') {
    await admin.from(table).update({ status: 'sent', sent_at: now }).eq('id', document.id)
  }
  return json(200, { ok: true, status: 'pending' })
}

/** Reads the envelope again and stores what changed. Safe to call several times. */
async function sync(request) {
  if (!request.provider_request_id || !OPEN.includes(request.status)) return request.status
  const session = await openSession(readConfig())
  const state = await getEnvelopeState(session, request.provider_request_id, request.signatories)
  const now = new Date().toISOString()
  const changes = {
    status: state.status,
    signatories: state.signatories,
    decline_reason: state.reason,
    last_event_at: now,
  }

  if (state.status !== 'signed') {
    must(await admin.from('signature_requests').update(changes).eq('id', request.id).in('status', OPEN))
    return state.status
  }

  const bytes = await downloadSigned(session, request.provider_request_id)
  const path = `${request.organization_id}/signature-${request.id}.pdf`
  must(await admin.storage.from('documents').upload(path, bytes, { contentType: 'application/pdf', upsert: true }))

  // Two notifications can arrive together: only the one that changes the row files the document.
  const claimed = must(
    await admin
      .from('signature_requests')
      .update({ ...changes, signed_pdf_url: path })
      .eq('id', request.id)
      .in('status', OPEN)
      .select('id'),
  )
  if (claimed.length === 0) return 'signed'

  try {
    await fileSignedDocument(request, state.signatories, path, bytes.length, now)
  } catch (failure) {
    await admin
      .from('signature_requests')
      .update({ status: 'in_progress', signed_pdf_url: null })
      .eq('id', request.id)
    throw failure
  }
  return 'signed'
}

async function fileSignedDocument(request, signatories, path, size, now) {
  const table = TABLES[request.document_type]
  if (!table) return
  if (table === 'training_contracts') return await fileSignedContract(request, signatories, path, size, now)
  const document = must(
    await admin.from(table).select('id, status, company_id').eq('id', request.document_id).maybeSingle(),
  )
  const existing = must(await admin.from('documents').select('id').eq('file_url', path).limit(1))
  if (existing.length === 0) {
    must(
      await admin.from('documents').insert({
        organization_id: request.organization_id,
        document_type: request.document_type,
        title: `${request.document_name} (signé)`,
        file_url: path,
        file_size: size,
        mime_type: 'application/pdf',
        company_id: document?.company_id ?? null,
        is_signed: true,
        signed_at: now,
        uploaded_by: request.created_by,
      }),
    )
  }
  if (!document) return
  const client = signatories.find((s) => s.party === 'client')
  if (table === 'quotes' && document.status !== 'converted') {
    must(await admin.from('quotes').update({ status: 'accepted', accepted_at: now }).eq('id', document.id))
  }
  if (table === 'conventions') {
    must(
      await admin
        .from('conventions')
        .update({
          status: 'signed',
          signed_at: now,
          signed_by_name: client ? `${client.first_name} ${client.last_name}`.trim() : null,
        })
        .eq('id', document.id),
    )
  }
}

/** The contract is concluded, and the withdrawal period starts, with the last signature. */
async function fileSignedContract(request, signatories, path, size, now) {
  const contract = must(
    await admin
      .from('training_contracts')
      .select('enrollment_id, enrollments(beneficiary_id)')
      .eq('id', request.document_id)
      .maybeSingle(),
  )
  const existing = must(await admin.from('documents').select('id').eq('file_url', path).limit(1))
  if (existing.length === 0) {
    must(
      await admin.from('documents').insert({
        organization_id: request.organization_id,
        document_type: 'contrat_formation',
        title: `${request.document_name} (signé)`,
        file_url: path,
        file_size: size,
        mime_type: 'application/pdf',
        enrollment_id: contract?.enrollment_id ?? null,
        beneficiary_id: contract?.enrollments?.beneficiary_id ?? null,
        is_signed: true,
        signed_at: now,
        uploaded_by: request.created_by,
      }),
    )
  }
  if (!contract) return
  const last = signatories.map((s) => s.signed_at).filter(Boolean).sort().at(-1) ?? now
  const signedOn = new Date(last).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' })
  must(
    await admin
      .from('enrollments')
      .update({
        convention_signed: true,
        convention_date: signedOn,
        contract_remote: true,
        retraction_deadline: withdrawalDeadline(signedOn, true),
      })
      .eq('id', contract.enrollment_id),
  )
}

async function handleHook(req) {
  let envelopeId
  try {
    const message = await req.json()
    envelopeId = message?.data?.envelopeId ?? message?.envelopeId
  } catch {
    return json(400, { error: 'invalid JSON body' })
  }
  if (typeof envelopeId !== 'string') return json(200, { ok: true })
  const request = must(
    await admin
      .from('signature_requests')
      .select('*')
      .eq('provider', 'docusign')
      .eq('provider_request_id', envelopeId)
      .maybeSingle(),
  )
  if (request) await sync(request)
  return json(200, { ok: true })
}

async function handleStaff(req) {
  const authHeader = req.headers.get('authorization') ?? ''
  if (!authHeader.startsWith('Bearer ')) return json(401, { error: 'missing bearer token' })
  const { data: userData, error } = await admin.auth.getUser(authHeader.slice(7))
  if (error || !userData.user) return json(401, { error: 'invalid session' })

  const caller = must(
    await admin
      .from('profiles')
      .select('id, organization_id, role, is_active')
      .eq('id', userData.user.id)
      .maybeSingle(),
  )
  if (
    !caller?.organization_id ||
    caller.is_active === false ||
    !['admin_of', 'gestionnaire', 'commercial'].includes(caller.role)
  ) {
    return json(403, { error: 'only staff can request signatures' })
  }

  let body
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'invalid JSON body' })
  }
  if (body.action === 'send') return await send(caller, body)
  if (body.action !== 'sync' && body.action !== 'cancel') return json(400, { error: 'unknown action' })

  const request = must(
    await admin
      .from('signature_requests')
      .select('*')
      .eq('id', body.request_id)
      .eq('organization_id', caller.organization_id)
      .maybeSingle(),
  )
  if (!request) return json(404, { error: 'Demande introuvable' })

  if (body.action === 'cancel' && OPEN.includes(request.status)) {
    if (request.provider_request_id) {
      const session = await openSession(readConfig())
      await voidEnvelope(session, request.provider_request_id, 'Demande annulée par l’expéditeur')
    } else {
      must(
        await admin
          .from('signature_requests')
          .update({ status: 'expired', decline_reason: 'Demande annulée avant l’envoi' })
          .eq('id', request.id),
      )
      return json(200, { ok: true, status: 'expired' })
    }
  }
  return json(200, { ok: true, status: await sync(request) })
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })
  try {
    return new URL(req.url).searchParams.has('hook') ? await handleHook(req) : await handleStaff(req)
  } catch (failure) {
    if (failure instanceof DocusignError) {
      console.error('docusign', failure.code, failure.message)
      return json(failure.code === 'not_configured' ? 503 : 502, { error: failure.message, code: failure.code })
    }
    console.error(failure)
    return json(500, { error: 'La demande n’a pas pu aboutir' })
  }
})
