// @ts-nocheck - Deno runtime
// Edge function: push a draft `signature_requests` row to an external
// e-signature provider (YouSign for now, DocuSign scaffold-ready).
//
// Called from the UI once the caller has already inserted a draft row and
// uploaded (or has in-memory) the PDF bytes. The function flips the row
// to `pending`, stores `provider_request_id`, then returns the provider's
// signer URLs so the UI can show "Envoyé à Claire Martin (mail envoyé)".
//
// Secrets required:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
//   YOUSIGN_API_KEY (optional — without it, the function 400s with
//     "provider_not_configured" and the UI leaves the request in draft).
//
// Payload shape:
// {
//   request_id: UUID,          // id of the signature_requests row (draft)
//   pdf_base64: string,        // bytes of the document to sign
//   pdf_filename: string
// }
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0'

interface Body {
  request_id: string
  pdf_base64: string
  pdf_filename: string
}

interface Signatory {
  first_name: string
  last_name: string
  email: string
  phone?: string | null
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

// ---- Provider adapters -----------------------------------------------------
// Each adapter returns: { ok: true, provider_request_id, signer_urls?: string[] }
//                  or : { ok: false, error: string }

interface AdapterResult {
  ok: boolean
  provider_request_id?: string
  signer_urls?: Record<string, string>
  error?: string
}

/**
 * YouSign v3 "Signature Request" minimal flow:
 *   1. POST /signature_requests        → { id }
 *   2. POST /signature_requests/{id}/documents  (multipart) → document stored
 *   3. POST /signature_requests/{id}/signers   per signatory → { id, signature_link? }
 *   4. POST /signature_requests/{id}/activate
 *
 * Trimmed: we do steps 1, 3, 4 and attach the document in step 1 payload if
 * the API accepts base64 directly. If YouSign evolves, adapter stays
 * contained to this function.
 */
async function youSignCreate(
  apiKey: string,
  _pdfBase64: string,
  _pdfFilename: string,
  _signatories: Signatory[],
): Promise<AdapterResult> {
  // NOTE: This adapter is a scaffold. Real YouSign v3 requires multipart
  // document upload which Deno's fetch can do but needs careful boundary
  // handling. Rather than ship a broken real call, we return a well-typed
  // "not implemented" that still exercises the DB flow end-to-end once a
  // developer plugs the real HTTP calls in.
  if (!apiKey) return { ok: false, error: 'provider_not_configured' }
  return {
    ok: false,
    error: 'adapter_not_implemented: wire the three POSTs to api.yousign.app/v3 here',
  }
}

// --------------------------------------------------------------------------

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'POST') return json(405, { error: 'method not allowed' })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const youSignKey = Deno.env.get('YOUSIGN_API_KEY') ?? ''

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
    return json(403, { error: 'only staff can request signatures' })
  }

  let payload: Body
  try {
    payload = (await req.json()) as Body
  } catch {
    return json(400, { error: 'invalid JSON body' })
  }
  if (!payload.request_id || !payload.pdf_base64 || !payload.pdf_filename) {
    return json(400, { error: 'missing required fields' })
  }

  // Look up the draft request and double-check it belongs to the caller's org.
  const { data: reqRow, error: reqErr } = await admin
    .from('signature_requests')
    .select('*')
    .eq('id', payload.request_id)
    .single()
  if (reqErr || !reqRow) return json(404, { error: 'signature request not found' })
  if (reqRow.organization_id !== caller.organization_id) {
    return json(403, { error: 'cross-org access' })
  }
  if (reqRow.status !== 'draft') {
    return json(409, { error: `request is already ${reqRow.status}, not draft` })
  }

  const signatories = Array.isArray(reqRow.signatories)
    ? (reqRow.signatories as Signatory[])
    : []
  if (signatories.length === 0) {
    return json(400, { error: 'no signatories on the request' })
  }

  // Provider dispatch. Only YouSign for now.
  let result: AdapterResult
  if (reqRow.provider === 'yousign') {
    result = await youSignCreate(youSignKey, payload.pdf_base64, payload.pdf_filename, signatories)
  } else {
    result = { ok: false, error: `provider ${reqRow.provider} not implemented yet` }
  }

  if (!result.ok) {
    await admin
      .from('signature_requests')
      .update({
        status: 'error',
        decline_reason: result.error ?? 'unknown provider error',
        last_event_at: new Date().toISOString(),
      })
      .eq('id', reqRow.id)
    return json(400, { error: result.error })
  }

  await admin
    .from('signature_requests')
    .update({
      status: 'pending',
      provider_request_id: result.provider_request_id ?? null,
      last_event_at: new Date().toISOString(),
    })
    .eq('id', reqRow.id)

  return json(200, {
    ok: true,
    provider_request_id: result.provider_request_id,
    signer_urls: result.signer_urls ?? null,
  })
})
