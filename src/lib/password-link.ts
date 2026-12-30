/**
 * Supabase sends reset and invitation links to the site root when the requested page is not in its
 * list of allowed URLs. The person would then be signed in without being asked for a password.
 */
export function passwordLinkTarget(location: Pick<Location, 'pathname' | 'hash'>): string | null {
  const params = new URLSearchParams(location.hash.slice(1))
  const setsPassword = ['recovery', 'invite'].includes(params.get('type') ?? '') && params.has('access_token')
  return setsPassword && location.pathname !== '/reset-password' ? `/reset-password${location.hash}` : null
}

const target = passwordLinkTarget(window.location)
if (target) window.history.replaceState(null, '', target)
