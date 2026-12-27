import { describe, it, expect } from 'vitest'
import { sha256Hex } from './sha256'

describe('sha256Hex', () => {
  it('hashes an empty blob to the known SHA-256 of ""', async () => {
    const hash = await sha256Hex(new Blob([]))
    expect(hash).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    )
  })

  it('hashes "hello" to its known SHA-256 digest', async () => {
    const hash = await sha256Hex(new Blob(['hello']))
    expect(hash).toBe(
      '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824',
    )
  })

  it('is stable across identical inputs of different Blob shapes', async () => {
    const a = await sha256Hex(new Blob(['tadribe']))
    const b = await sha256Hex(new Blob(['tadr', 'ibe']))
    expect(a).toBe(b)
  })

  it('returns 64 hex characters for arbitrary binary input', async () => {
    const bytes = new Uint8Array([0, 1, 2, 3, 255])
    const hash = await sha256Hex(new Blob([bytes]))
    expect(hash).toMatch(/^[0-9a-f]{64}$/)
  })

  it('produces different digests for different inputs', async () => {
    const a = await sha256Hex(new Blob(['a']))
    const b = await sha256Hex(new Blob(['b']))
    expect(a).not.toBe(b)
  })
})
