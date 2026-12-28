// @ts-nocheck - Deno runtime
// Edge function: email open / click tracking endpoint.
//
// Routes:
//   GET /email-track?t=<uuid>&k=open             → 1x1 transparent GIF, records an open
//   GET /email-track?t=<uuid>&k=click&u=<url>    → 302 redirect to the target url, records a click
//
// This endpoint is intentionally UNAUTHENTICATED: email recipients hit it with
// nothing but their mail client. We use the SERVICE_ROLE_KEY to call the
// public.track_email_open / public.track_email_click RPCs, both marked
// SECURITY DEFINER — they look up the row by tracking_id and silently no-op
// if it doesn't match, so there is no oracle for stealing tracking ids.
//
// Secrets required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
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

function ipFromHeaders(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]?.trim() ?? null
  return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip') ?? null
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

  if (!tracking || !/^[0-9a-f-]{36}$/i.test(tracking)) {
    // Unknown tokens still get a pixel on open, so broken email clients don't
    // render a broken-image icon, but we never bounce a click to a bad URL.
    return kind === 'click' ? new Response('bad request', { status: 400, headers: corsHeaders }) : pixelResponse()
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } })

  const ip = ipFromHeaders(req)
  const ua = req.headers.get('user-agent')

  if (kind === 'click') {
    if (!target || !isSafeRedirect(target)) {
      return new Response('unsafe redirect', { status: 400, headers: corsHeaders })
    }
    // Only follow links that were in the email, so this is not an open redirect
    const { data: email } = await admin
      .from('document_emails')
      .select('body')
      .eq('tracking_id', tracking)
      .maybeSingle()
    if (!email?.body?.includes(target)) {
      return new Response('unknown link', { status: 400, headers: corsHeaders })
    }
    await admin.rpc('track_email_click', {
      tracking,
      clicked_url: target,
      ua,
      client_ip: ip,
    })
    return new Response(null, {
      status: 302,
      headers: {
        ...corsHeaders,
        Location: target,
        'Cache-Control': 'no-store',
      },
    })
  }

  // Default: pixel open.
  await admin.rpc('track_email_open', {
    tracking,
    ua,
    client_ip: ip,
  })
  return pixelResponse()
})
