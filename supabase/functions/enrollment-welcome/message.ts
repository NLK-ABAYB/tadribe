// Text of the welcome email. No Deno dependency, so that Vitest can test it.

export interface WelcomeData {
  firstName: string
  lastName: string
  formation: string
  organization: string
  startDate: string
  endDate: string
  /** First sessions of the first day, e.g. 09:00:00. */
  startTime: string | null
  location: string
  link: string
}

export interface Template {
  subject: string
  body: string
}

const DEFAULT: Template = {
  subject: 'Votre formation « {{formation.title}} »',
  body: `Bonjour {{beneficiary.first_name}},

Votre inscription à la formation « {{formation.title}} » est confirmée.

{{session.when}}
{{session.location}}

Votre convocation et les documents à lire avant de commencer sont ici :
{{dossier.link}}

Si vous avez besoin d’un aménagement, répondez à cet email : nous en parlerons ensemble.

À bientôt,
{{organization.name}}`,
}

function day(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function whenOf({ startDate, endDate, startTime }: WelcomeData): string {
  const time = startTime ? ` à ${startTime.slice(0, 5).replace(':', 'h')}` : ''
  if (startDate === endDate) return `Date : ${day(startDate)}${time}`
  return `Début : ${day(startDate)}${time}\nFin : ${day(endDate)}`
}

/** Address as stored on a location: { street, postal_code, city }. */
export function placeOf(session: {
  is_remote: boolean | null
  locations: { name: string; address: unknown } | null
}): string {
  if (session.is_remote) return 'Formation à distance'
  if (!session.locations) return 'Lieu communiqué prochainement'
  const address = (session.locations.address ?? {}) as Record<string, string | undefined>
  const city = [address.postal_code, address.city].filter(Boolean).join(' ')
  return ['Lieu : ' + session.locations.name, address.street, city].filter(Boolean).join(', ')
}

export function buildMessage(data: WelcomeData, template: Template | null): Template {
  const values: Record<string, string> = {
    'formation.title': data.formation,
    'session.start_date': new Date(data.startDate).toLocaleDateString('fr-FR', { timeZone: 'UTC' }),
    'session.end_date': new Date(data.endDate).toLocaleDateString('fr-FR', { timeZone: 'UTC' }),
    'session.when': whenOf(data),
    'session.location': data.location,
    'beneficiary.first_name': data.firstName,
    'beneficiary.last_name': data.lastName,
    'organization.name': data.organization,
    'dossier.link': data.link,
  }
  const fill = (text: string) => text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_match, key: string) => values[key] ?? '')
  const { subject, body } = template ?? DEFAULT
  const text = fill(body)
  return {
    subject: fill(subject).replace(/\s+/g, ' ').trim(),
    // A template written before the link existed still has to give it.
    body: text.includes(data.link) ? text : `${text}\n\nVotre convocation et vos documents : ${data.link}`,
  }
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c])

export function toHtml(body: string, pixelUrl: string): string {
  const content = body
    .split(/(https?:\/\/[^\s<>"]*[^\s<>"'.,;:!?)\]])/)
    .map((part, i) =>
      i % 2 === 0
        ? escapeHtml(part).replace(/\n/g, '<br/>')
        : `<a href="${escapeHtml(part)}">${escapeHtml(part)}</a>`,
    )
    .join('')
  return `<div style="font-family:sans-serif;line-height:1.5">${content}<img src="${escapeHtml(pixelUrl)}" width="1" height="1" alt="" style="display:none" /></div>`
}
