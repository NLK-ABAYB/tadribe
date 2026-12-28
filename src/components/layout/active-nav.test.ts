import { describe, it, expect } from 'vitest'
import { findActiveHref } from './active-nav'

const HREFS = ['/dashboard', '/dashboard/sessions', '/dashboard/parametres', '/dashboard/parametres/emails']

describe('findActiveHref', () => {
  it('matches the exact entry', () => {
    expect(findActiveHref('/dashboard', HREFS)).toBe('/dashboard')
  })
  it('keeps the section entry active on a detail page', () => {
    expect(findActiveHref('/dashboard/sessions/42', HREFS)).toBe('/dashboard/sessions')
  })
  it('prefers the nested entry over its parent', () => {
    expect(findActiveHref('/dashboard/parametres/emails', HREFS)).toBe('/dashboard/parametres/emails')
  })
  it('does not match on a shared prefix', () => {
    expect(findActiveHref('/dashboard/sessions-archive', ['/dashboard/sessions'])).toBeUndefined()
  })
})
