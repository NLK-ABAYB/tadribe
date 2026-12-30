import { describe, expect, it } from 'vitest'
import { passwordLinkTarget } from './password-link'

describe('passwordLinkTarget', () => {
  it('sends reset and invitation links to the password page, with their session', () => {
    expect(passwordLinkTarget({ pathname: '/', hash: '#access_token=a&type=recovery' })).toBe('/reset-password#access_token=a&type=recovery')
    expect(passwordLinkTarget({ pathname: '/', hash: '#access_token=a&type=invite' })).toMatch(/^\/reset-password#/)
  })

  it('leaves every other address alone', () => {
    expect(passwordLinkTarget({ pathname: '/reset-password', hash: '#access_token=a&type=recovery' })).toBeNull()
    expect(passwordLinkTarget({ pathname: '/dashboard', hash: '#access_token=a&type=magiclink' })).toBeNull()
    expect(passwordLinkTarget({ pathname: '/', hash: '#tarifs' })).toBeNull()
  })
})
