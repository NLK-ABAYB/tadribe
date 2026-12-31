// Text of the survey emails. No Deno dependency, so that Vitest can test it.

export interface SurveyMail {
  type: string
  firstName: string | null
  formation: string
  organization: string
  link: string
  reminder: boolean
}

const OPENINGS: Record<string, (formation: string) => string> = {
  satisfaction_chaud: (f) => `Vous venez de terminer la formation « ${f} ». Votre avis nous aide à l’améliorer.`,
  satisfaction_froid: (f) => `Vous avez suivi la formation « ${f} » il y a quelques mois. Que vous apporte-t-elle aujourd’hui dans votre travail ?`,
  satisfaction_entreprise: (f) => `Des personnes de votre entreprise ont suivi la formation « ${f} ». Répond-elle à votre besoin ?`,
  evaluation_enseignements: (f) => `Que pensez-vous des cours de la formation « ${f} » ?`,
}

export function buildSurveyMail({ type, firstName, formation, organization, link, reminder }: SurveyMail) {
  const fromCompany = type === 'satisfaction_entreprise'
  const subject = `${reminder ? 'Rappel : votre' : 'Votre'} avis sur la formation « ${formation} »`
  const body = [
    `Bonjour${firstName ? ` ${firstName}` : ''},`,
    OPENINGS[type](formation),
    `Répondre au questionnaire, en quelques minutes :\n${link}`,
    fromCompany ? 'Une seule réponse par entreprise est attendue. Vous pouvez la signer ou non.' : 'Votre nom n’est pas enregistré avec vos réponses.',
    ...(reminder ? ['Vous avez déjà répondu ? Ne tenez pas compte de ce message : nous ne savons pas qui a répondu.'] : []),
    `Merci,\n${organization}`,
  ].join('\n\n')
  return { subject: subject.replace(/\s+/g, ' '), body }
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c])

/** No tracking pixel: the hour of opening could reveal who wrote an answer. */
export function toHtml(body: string, link: string): string {
  const url = escapeHtml(link)
  const content = body
    .split(link)
    .map((part) => escapeHtml(part).replace(/\n/g, '<br/>'))
    .join(`<a href="${url}">${url}</a>`)
  return `<div style="font-family:sans-serif;line-height:1.5">${content}</div>`
}
