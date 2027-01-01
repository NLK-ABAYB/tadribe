// @ts-nocheck - Deno runtime
// Edge function: serves the emails sent before tracking was stopped. Nothing is recorded any more.
//   GET /email-track?t=<uuid>&k=open             -> 1x1 transparent GIF
//   GET /email-track?t=<uuid>&k=click&u=<url>    -> redirects to a link that was in the email
// Public: recipients only have their mail client.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.56.0'

const TRANSPARENT_GIF = Uint8Array.from([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00, 0x00,
  0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21, 0xf9, 0x04, 0x01, 0x00, 0x00, 0x00,
  0x00, 0x2c, 0x00, 0x00, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02,
  0x44, 0x01, 0x00, 0x3b,
])

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
}

function pixelResponse() {
  return new Response(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      Pragma: 'no-cache',
    },
  })
}

/** Reject non-http(s) targets and schemes like javascript: or data: */
function isSafeRedirect(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (req.method !== 'GET') {
    return new Response('method not allowed', { status: 405, headers: corsHeaders })
  }

  const url = new URL(req.url)
  const tracking = url.searchParams.get('t')
  const kind = url.searchParams.get('k') ?? 'open'
  const target = url.searchParams.get('u')

  if (kind !== 'click') return pixelResponse()
  if (!tracking || !/^[0-9a-f-]{36}$/i.test(tracking)) {
    return new Response('bad request', { status: 400, headers: corsHeaders })
  }
  if (!target || !isSafeRedirect(target)) {
    return new Response('unsafe redirect', { status: 400, headers: corsHeaders })
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  })
  // Only follow links that were in the email, so this is not an open redirect
  const { data: email } = await admin
    .from('document_emails')
    .select('body')
    .eq('tracking_id', tracking)
    .maybeSingle()
  if (!email?.body?.includes(target)) {
    return new Response('unknown link', { status: 400, headers: corsHeaders })
  }
  return new Response(null, {
    status: 302,
    headers: { ...corsHeaders, Location: target, 'Cache-Control': 'no-store' },
  })
})
