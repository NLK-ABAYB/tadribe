// Docusign eSignature REST v2.1. Web APIs only, so that the tests can run it outside Deno.

export type Party = 'client' | 'organisme'

export interface Signatory {
  first_name: string
  last_name: string
  email: string
  party: Party
  status?: 'pending' | 'signed' | 'declined'
  signed_at?: string | null
}

export type RequestStatus = 'pending' | 'in_progress' | 'signed' | 'declined' | 'expired'

export interface DocusignConfig {
  integrationKey: string
  userId: string
  privateKey: string
  accountId?: string
  production: boolean
}

export interface DocusignSession {
  token: string
  /** https://…docusign.net/restapi/v2.1/accounts/… */
  base: string
}

export class DocusignError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

const base64Url = (bytes: Uint8Array) => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function derLength(length: number): number[] {
  if (length < 0x80) return [length]
  const bytes: number[] = []
  for (let rest = length; rest > 0; rest >>= 8) bytes.unshift(rest & 0xff)
  return [0x80 | bytes.length, ...bytes]
}

/** Docusign gives a PKCS#1 key ("BEGIN RSA PRIVATE KEY"), Web Crypto only reads PKCS#8. */
export function privateKeyToPkcs8(pem: string): Uint8Array<ArrayBuffer> {
  const isPkcs1 = pem.includes('BEGIN RSA PRIVATE KEY')
  const body = pem.replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')
  const key = Uint8Array.from(atob(body), (c) => c.charCodeAt(0))
  if (!isPkcs1) return key
  // version 0, then the algorithm identifier rsaEncryption
  const header = [0x02, 0x01, 0x00, 0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00]
  const octets = [0x04, ...derLength(key.length)]
  const content = header.length + octets.length + key.length
  return Uint8Array.from([0x30, ...derLength(content), ...header, ...octets, ...key])
}

export async function buildAssertion(config: DocusignConfig, now = Math.floor(Date.now() / 1000)) {
  const encode = (value: unknown) => base64Url(new TextEncoder().encode(JSON.stringify(value)))
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    iss: config.integrationKey,
    sub: config.userId,
    aud: oauthHost(config),
    iat: now,
    exp: now + 3600,
    scope: 'signature impersonation',
  })}`
  const key = await crypto.subtle.importKey(
    'pkcs8',
    privateKeyToPkcs8(config.privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned))
  return `${unsigned}.${base64Url(new Uint8Array(signature))}`
}

const oauthHost = (config: DocusignConfig) =>
  config.production ? 'account.docusign.com' : 'account-d.docusign.com'

async function readJson(response: Response) {
  const text = await response.text()
  try {
    return JSON.parse(text)
  } catch {
    return { message: text.slice(0, 200) }
  }
}

export async function openSession(config: DocusignConfig, fetcher: typeof fetch = fetch): Promise<DocusignSession> {
  const host = oauthHost(config)
  let assertion: string
  try {
    assertion = await buildAssertion(config)
  } catch {
    throw new DocusignError('invalid_private_key', 'La clé privée Docusign est illisible')
  }
  const tokenResponse = await fetcher(`https://${host}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }).toString(),
  })
  const token = await readJson(tokenResponse)
  if (!tokenResponse.ok) {
    const code = String(token.error ?? tokenResponse.status)
    throw new DocusignError(
      code,
      code === 'consent_required'
        ? 'Docusign attend l’autorisation du compte pour Tadribe'
        : `Connexion à Docusign refusée (${token.error_description ?? code})`,
    )
  }

  const infoResponse = await fetcher(`https://${host}/oauth/userinfo`, {
    headers: { Authorization: `Bearer ${token.access_token}` },
  })
  const info = await readJson(infoResponse)
  const accounts: { account_id: string; is_default: boolean; base_uri: string }[] = info.accounts ?? []
  const account = config.accountId
    ? accounts.find((a) => a.account_id === config.accountId)
    : (accounts.find((a) => a.is_default) ?? accounts[0])
  if (!infoResponse.ok || !account) {
    throw new DocusignError('account_not_found', 'Compte Docusign introuvable')
  }
  return {
    token: token.access_token,
    base: `${account.base_uri}/restapi/v2.1/accounts/${account.account_id}`,
  }
}

async function call(session: DocusignSession, path: string, init: RequestInit = {}, fetcher: typeof fetch = fetch) {
  const response = await fetcher(`${session.base}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' },
  })
  if (!response.ok) {
    const error = await readJson(response)
    throw new DocusignError(
      String(error.errorCode ?? response.status),
      `Docusign a refusé la demande (${error.message ?? response.status})`,
    )
  }
  return response
}

export interface EnvelopeInput {
  documentName: string
  organizationName: string
  pdfBase64: string
  signatories: Signatory[]
  spots: Record<string, Spot>
  webhookUrl: string
}

export interface TextItem {
  str: string
  width: number
  /** PDF matrix: the text starts at [4], [5], counted from the bottom of the page. */
  transform: number[]
}

export interface Spot {
  page: number
  x: number
  /** From the top of the page to the baseline of the text. */
  y: number
}

/**
 * The PDF templates mark the places to fill in white: /sig_client/, /date_client/, /sig_organisme/.
 * Docusign can search for such marks itself, but it misplaces them in the PDFs of react-pdf,
 * whose coordinates are flipped: the signature then falls outside the page.
 */
export function locateMarks(pages: { height: number; items: TextItem[] }[]): Record<string, Spot> {
  const spots: Record<string, Spot> = {}
  pages.forEach(({ height, items }, index) => {
    for (const { str, width, transform } of items) {
      for (const match of str.matchAll(/\/((?:sig|date)_(?:client|organisme))\//g)) {
        spots[match[1]] = {
          page: index + 1,
          x: transform[4] + (width * match.index) / str.length,
          y: height - transform[5],
        }
      }
    }
  })
  return spots
}

const SIGNATURE_HEIGHT = 42
const DATE_HEIGHT = 9

function tabAt(spot: Spot, height: number) {
  return {
    documentId: '1',
    pageNumber: String(spot.page),
    xPosition: String(Math.round(spot.x)),
    yPosition: String(Math.max(0, Math.round(spot.y - height))),
  }
}

export function buildEnvelope(input: EnvelopeInput) {
  const subject = `${input.documentName} à signer`.slice(0, 100)
  // The client signs first, then the training organisation.
  const signers = input.signatories.map((s, index) => ({
    email: s.email,
    name: `${s.first_name} ${s.last_name}`.trim(),
    recipientId: String(index + 1),
    routingOrder: s.party === 'client' ? '1' : '2',
    emailNotification: {
      supportedLanguage: 'fr',
      emailSubject: subject,
      emailBody: `Bonjour,\n\n${input.organizationName} vous invite à signer le document « ${input.documentName} ».`,
    },
    tabs: {
      signHereTabs: [tabAt(input.spots[`sig_${s.party}`], SIGNATURE_HEIGHT)],
      dateSignedTabs: input.spots[`date_${s.party}`]
        ? [{ ...tabAt(input.spots[`date_${s.party}`], DATE_HEIGHT), fontSize: 'size9' }]
        : [],
    },
  }))
  return {
    status: 'sent',
    emailSubject: subject,
    documents: [
      { documentId: '1', name: input.documentName, fileExtension: 'pdf', documentBase64: input.pdfBase64 },
    ],
    recipients: { signers },
    notification: {
      useAccountDefaults: 'false',
      reminders: { reminderEnabled: 'true', reminderDelay: '3', reminderFrequency: '5' },
      expirations: { expireEnabled: 'true', expireAfter: '30', expireWarn: '3' },
    },
    eventNotification: {
      url: input.webhookUrl,
      requireAcknowledgment: 'true',
      loggingEnabled: 'true',
      deliveryMode: 'SIM',
      events: ['envelope-delivered', 'envelope-completed', 'envelope-declined', 'envelope-voided', 'recipient-completed'],
      eventData: { version: 'restv2.1', format: 'json' },
    },
  }
}

export async function sendEnvelope(session: DocusignSession, input: EnvelopeInput, fetcher?: typeof fetch) {
  const response = await call(
    session,
    '/envelopes',
    { method: 'POST', body: JSON.stringify(buildEnvelope(input)) },
    fetcher,
  )
  return String((await response.json()).envelopeId)
}

export interface EnvelopeState {
  status: RequestStatus
  signatories: Signatory[]
  reason: string | null
}

interface RawEnvelope {
  status?: string
  voidedReason?: string
  recipients?: {
    signers?: { recipientId: string; status?: string; signedDateTime?: string; declinedReason?: string }[]
  }
}

export function readEnvelope(envelope: RawEnvelope, known: Signatory[]): EnvelopeState {
  const signers = envelope.recipients?.signers ?? []
  const signatories = known.map((s, index): Signatory => {
    const signer = signers.find((r) => r.recipientId === String(index + 1))
    if (signer?.status === 'completed') return { ...s, status: 'signed', signed_at: signer.signedDateTime ?? null }
    if (signer?.status === 'declined') return { ...s, status: 'declined', signed_at: null }
    return { ...s, status: 'pending', signed_at: null }
  })
  const reason =
    envelope.status === 'declined'
      ? (signers.find((r) => r.status === 'declined')?.declinedReason ?? null)
      : envelope.status === 'voided'
        ? (envelope.voidedReason ?? null)
        : null
  const started = envelope.status === 'delivered' || signatories.some((s) => s.status === 'signed')
  const status: RequestStatus =
    envelope.status === 'completed'
      ? 'signed'
      : envelope.status === 'declined'
        ? 'declined'
        : envelope.status === 'voided'
          ? 'expired'
          : started
            ? 'in_progress'
            : 'pending'
  return { status, signatories, reason }
}

export async function getEnvelopeState(
  session: DocusignSession,
  envelopeId: string,
  known: Signatory[],
  fetcher?: typeof fetch,
) {
  const response = await call(session, `/envelopes/${encodeURIComponent(envelopeId)}?include=recipients`, {}, fetcher)
  return readEnvelope(await response.json(), known)
}

/** The signed document followed by Docusign's certificate of completion. */
export async function downloadSigned(session: DocusignSession, envelopeId: string, fetcher?: typeof fetch) {
  const response = await call(
    session,
    `/envelopes/${encodeURIComponent(envelopeId)}/documents/combined?certificate=true`,
    {},
    fetcher,
  )
  return new Uint8Array(await response.arrayBuffer())
}

export async function voidEnvelope(session: DocusignSession, envelopeId: string, reason: string, fetcher?: typeof fetch) {
  await call(
    session,
    `/envelopes/${encodeURIComponent(envelopeId)}`,
    { method: 'PUT', body: JSON.stringify({ status: 'voided', voidedReason: reason }) },
    fetcher,
  )
}
