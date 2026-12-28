/**
 * Helpers for the émargement QR flow.
 *
 * Signing URLs are built from the current page's origin + the slot's
 * signature_token. Keeping it origin-based (not hard-coded) means the same
 * code works in dev, preview deploys, and prod without configuration.
 */

export function buildSigningUrl(token: string, origin?: string): string {
  const base = origin ?? (typeof window !== 'undefined' ? window.location.origin : '')
  return `${base}/emargement/${token}`
}

/**
 * Validate a UUID v4-ish shape. We don't enforce the version nibble because
 * the DB default `gen_random_uuid()` already produces v4 — this is just a
 * cheap sanity check at route-param level.
 */
export function isValidToken(token: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)
}
