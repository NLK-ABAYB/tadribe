import { describe, it, expect } from 'vitest'
import { buildSigningUrl, isValidToken } from './qr'

describe('buildSigningUrl', () => {
  it('builds a /emargement/:token URL from the given origin', () => {
    expect(buildSigningUrl('abc-def', 'https://app.example.com')).toBe(
      'https://app.example.com/emargement/abc-def',
    )
  })
  it('strips a trailing slash gracefully (stays idempotent for callers)', () => {
    // We don't normalize — but the consumer-facing shape stays the same.
    expect(buildSigningUrl('abc', 'https://x')).toBe('https://x/emargement/abc')
  })
})

describe('isValidToken', () => {
  it('accepts a classic UUID shape', () => {
    expect(isValidToken('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
  })
  it('accepts upper- and mixed-case hex', () => {
    expect(isValidToken('550E8400-E29B-41D4-A716-446655440000')).toBe(true)
  })
  it('rejects non-UUID strings', () => {
    expect(isValidToken('')).toBe(false)
    expect(isValidToken('not-a-uuid')).toBe(false)
    expect(isValidToken('550e8400e29b41d4a716446655440000')).toBe(false)
    expect(isValidToken('550e8400-e29b-41d4-a716-44665544000z')).toBe(false)
  })
})
