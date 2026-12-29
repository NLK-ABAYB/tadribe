// @vitest-environment node
import { createVerify, generateKeyPairSync } from 'node:crypto'
import {
  buildAssertion,
  buildEnvelope,
  openSession,
  readEnvelope,
  type DocusignConfig,
  type Signatory,
} from '../../../supabase/functions/request-signature/docusign'

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const pkcs1 = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString()
const pkcs8 = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()

const config = (values: Partial<DocusignConfig> = {}): DocusignConfig => ({
  integrationKey: 'key',
  userId: 'user',
  privateKey: pkcs1,
  production: false,
  ...values,
})
const signatories: Signatory[] = [
  { first_name: 'Claire', last_name: 'Martin', email: 'claire@example.com', party: 'client' },
  { first_name: 'Paul', last_name: 'Durand', email: 'paul@example.com', party: 'organisme' },
]
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status })

describe('buildAssertion', () => {
  it.each([
    ['PKCS#1', pkcs1],
    ['PKCS#8', pkcs8],
    ['PKCS#1 collée sur une ligne', pkcs1.replace(/\n/g, '\\n')],
  ])('signe avec une clé %s', async (_name, key) => {
    const [header, claims, signature] = (await buildAssertion(config({ privateKey: key }), 1000)).split('.')
    const verifier = createVerify('RSA-SHA256').update(`${header}.${claims}`)
    expect(verifier.verify(publicKey, signature, 'base64url')).toBe(true)
    expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toEqual({
      iss: 'key',
      sub: 'user',
      aud: 'account-d.docusign.com',
      iat: 1000,
      exp: 4600,
      scope: 'signature impersonation',
    })
  })
})

describe('openSession', () => {
  it('prend le compte par défaut et son adresse', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reply(200, { access_token: 'abc' }))
      .mockResolvedValueOnce(
        reply(200, {
          accounts: [
            { account_id: '1', is_default: false, base_uri: 'https://a' },
            { account_id: '2', is_default: true, base_uri: 'https://eu.docusign.net' },
          ],
        }),
      )
    const session = await openSession(config({ production: true }), fetcher)
    expect(session).toEqual({ token: 'abc', base: 'https://eu.docusign.net/restapi/v2.1/accounts/2' })
    expect(fetcher.mock.calls[0][0]).toBe('https://account.docusign.com/oauth/token')
  })

  it('explique que l’autorisation du compte manque', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply(400, { error: 'consent_required' }))
    await expect(openSession(config(), fetcher)).rejects.toMatchObject({ code: 'consent_required' })
  })

  it('signale une clé illisible', async () => {
    await expect(openSession(config({ privateKey: 'abc' }), vi.fn())).rejects.toMatchObject({
      code: 'invalid_private_key',
    })
  })
})

describe('buildEnvelope', () => {
  const envelope = buildEnvelope({
    documentName: 'Convention CONV-2026-001',
    organizationName: 'Mon OF',
    pdfBase64: 'JVBERi0=',
    signatories,
    webhookUrl: 'https://example.com/hook',
  })

  it('fait signer le client puis l’organisme, chacun à sa place', () => {
    const { signers } = envelope.recipients
    expect(signers.map((s) => s.routingOrder)).toEqual(['1', '2'])
    expect(signers.map((s) => s.tabs.signHereTabs[0].anchorString)).toEqual(['/sig_client/', '/sig_organisme/'])
  })

  it('limite l’objet de l’email à 100 caractères', () => {
    const long = buildEnvelope({
      documentName: 'x'.repeat(200),
      organizationName: '',
      pdfBase64: '',
      signatories,
      webhookUrl: '',
    })
    expect(long.emailSubject).toHaveLength(100)
  })
})

describe('readEnvelope', () => {
  const read = (status: string, first = 'sent', extra = {}) =>
    readEnvelope(
      { status, ...extra, recipients: { signers: [{ recipientId: '1', status: first, declinedReason: 'Trop cher' }, { recipientId: '2', status: 'created' }] } },
      signatories,
    )

  it.each([
    ['sent', 'sent', 'pending'],
    ['delivered', 'delivered', 'in_progress'],
    ['sent', 'completed', 'in_progress'],
    ['completed', 'completed', 'signed'],
    ['declined', 'declined', 'declined'],
    ['voided', 'sent', 'expired'],
  ])('enveloppe %s, signataire %s : %s', (status, first, expected) => {
    expect(read(status, first).status).toBe(expected)
  })

  it('reprend le motif du refus ou de l’annulation', () => {
    expect(read('declined', 'declined').reason).toBe('Trop cher')
    expect(read('voided', 'sent', { voidedReason: 'Envelope expired' }).reason).toBe('Envelope expired')
    expect(read('sent').reason).toBeNull()
  })

  it('suit chaque signataire', () => {
    expect(read('sent', 'completed').signatories.map((s) => s.status)).toEqual(['signed', 'pending'])
  })
})
