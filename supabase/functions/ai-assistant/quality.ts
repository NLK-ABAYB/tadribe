// What the quality drafts send to Claude: figures and comments, without known names or health information.
// No Deno dependency, so that Vitest can test it.

const HEALTH =
  /handicap|\brqth\b|\bpsh\b|\bmdph\b|agefiph|invalidité|dyslexi|dyspraxi|dyscalculi|dysphasi|\bdys\b|autis|\btdah\b|malentend|malvoyan|surdité|\bsourde?s?\b|aveugle|fauteuil roulant|maladie|malade|enceinte|grossesse|dépressi|burn.?out|cancer|diabét|épilep|hospitali|arrêt de travail|traitement médical/i

export const mentionsHealth = (text: string) => HEALTH.test(text)

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export interface Person {
  first_name: string | null
  last_name: string | null
}

export type Redact = (text: string) => string

/** Masks emails, phone numbers and the names of people the organization knows. */
export function redactor(people: Person[]): Redact {
  const names = new Set<string>()
  for (const { first_name, last_name } of people) {
    for (const part of `${first_name ?? ''} ${last_name ?? ''}`.split(/[\s'’-]+/)) {
      if (part.length >= 3) names.add(fold(part))
    }
  }
  return (text) =>
    text
      .replace(/[^\s@<>]+@[^\s@<>]+\.\w+/g, '[email]')
      .replace(/(?:\+33|0033|\b0)[\s.-]?[1-9](?:[\s.-]?\d{2}){4}\b/g, '[téléphone]')
      // A capital is required: "claire" and "pierre" are also ordinary words
      .replace(/\p{Lu}[\p{L}\p{M}]+/gu, (word) => (names.has(fold(word)) ? '[nom]' : word))
      .replace(/(M\.|Mr|Mme|Mlle|Monsieur|Madame)\s+\p{Lu}[\p{L}\p{M}-]+/gu, '$1 [nom]')
}

const written = (value: unknown, redact: Redact, limit = 800) =>
  redact(String(value ?? '').replace(/\s+/g, ' ').trim()).slice(0, limit)

const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length
const outOfFive = (rating: number) => `${rating.toFixed(1).replace('.', ',')} / 5`

export interface Survey {
  eval_type: string
  questions: unknown
  evaluation_responses: { answers: unknown }[]
}

interface RawQuestion {
  id?: string
  text?: string
  type?: string
  scale?: number
}

const questionsOf = (survey: Survey) =>
  (Array.isArray(survey.questions) ? (survey.questions as RawQuestion[]) : []).map((q, i) => ({
    ...q,
    id: q.id ?? `q${i + 1}`,
  }))

function valuesOf(survey: Survey, id: string): unknown[] {
  return survey.evaluation_responses
    .map((r) => (r.answers as Record<string, unknown> | null)?.[id])
    .filter((v) => v !== undefined && v !== null && v !== '')
}

function ratingsOf(survey: Survey, question: { id: string; scale?: number }): number[] {
  return valuesOf(survey, question.id)
    .map((v) => (Number(v) / (question.scale ?? 5)) * 5)
    .filter(Number.isFinite)
}

const RESPONDENTS: Record<string, string> = {
  satisfaction_chaud: 'stagiaires, en fin de formation',
  satisfaction_froid: 'stagiaires, trois mois après la formation',
  satisfaction_entreprise: 'entreprises clientes',
  satisfaction_financeur: 'financeurs',
}

const MAX_COMMENTS = 200

/** `excluded` counts the comments left out because they mention health. */
export function surveyPrompt(
  survey: Survey,
  formation: string | null,
  redact: Redact,
): { prompt: string; excluded: number } | null {
  if (survey.evaluation_responses.length === 0) return null
  let excluded = 0
  let room = MAX_COMMENTS
  const lines = questionsOf(survey).flatMap((question) => {
    const label = `Question : ${written(question.text, redact, 300)}`
    if (question.type === 'rating') {
      const ratings = ratingsOf(survey, question)
      if (ratings.length === 0) return []
      const low = ratings.filter((r) => r < 3).length
      return [`${label}\nMoyenne ${outOfFive(mean(ratings))} (${ratings.length} notes, dont ${low} sous 3)`]
    }
    if (question.type === 'choice') return []
    const comments = valuesOf(survey, question.id).map(String)
    const kept = comments.filter((c) => !mentionsHealth(c))
    excluded += comments.length - kept.length
    const shown = kept.slice(0, room).map((c) => `- ${written(c, redact)}`)
    room -= shown.length
    return shown.length ? [`${label}\n${shown.join('\n')}`] : []
  })
  if (lines.length === 0) return null
  const header = [
    `Répondants : ${RESPONDENTS[survey.eval_type] ?? 'non précisé'}`,
    `Nombre de réponses : ${survey.evaluation_responses.length}`,
    ...(formation ? [`Formation : ${written(formation, redact, 200)}`] : []),
  ].join('\n')
  return { prompt: `${header}\n\n${lines.join('\n\n')}`, excluded }
}

export interface ComplaintFacts {
  subject: string
  description: string
  category: string | null
  severity: string | null
  complainant_type: string | null
  complainant_name: string | null
}

export function complaintPrompt(complaint: ComplaintFacts, redact: Redact): string {
  // The complainant may be unknown to the organization's lists
  const own = redactor([{ first_name: complaint.complainant_name, last_name: null }])
  const clean: Redact = (text) => own(redact(text))
  return [
    `Origine : ${complaint.complainant_type ?? 'non précisée'}`,
    `Sujet : ${complaint.category ?? 'non précisé'}`,
    `Gravité : ${complaint.severity ?? 'non précisée'}`,
    `Objet : ${written(complaint.subject, clean, 300)}`,
    `Faits rapportés : ${written(complaint.description, clean, 4000)}`,
  ].join('\n')
}

export interface ReviewFacts {
  surveys: Survey[]
  complaints: { category: string | null; severity: string | null; status: string | null }[]
  actions: {
    title: string
    status: string | null
    due_date: string | null
    indicator_before: string | null
    indicator_after: string | null
  }[]
  enrollments: { status: string | null }[]
  previousDecisions: string[]
}

function tally(values: (string | null)[]): string {
  const counts = new Map<string, number>()
  for (const value of values) counts.set(value ?? 'non précisé', (counts.get(value ?? 'non précisé') ?? 0) + 1)
  return [...counts].map(([value, count]) => `${value} ${count}`).join(', ')
}

/** Figures of the last twelve months. Null when there is nothing to analyse. */
export function reviewPrompt(facts: ReviewFacts, today: string, redact: Redact): string | null {
  const sections: string[] = []

  for (const [type, label] of Object.entries(RESPONDENTS)) {
    const surveys = facts.surveys.filter((s) => s.eval_type === type && s.evaluation_responses.length > 0)
    const byQuestion = new Map<string, number[]>()
    for (const survey of surveys) {
      for (const question of questionsOf(survey).filter((q) => q.type === 'rating')) {
        const text = written(question.text, redact, 200)
        byQuestion.set(text, [...(byQuestion.get(text) ?? []), ...ratingsOf(survey, question)])
      }
    }
    const rows = [...byQuestion]
      .filter(([, ratings]) => ratings.length > 0)
      .map(([text, ratings]) => `- ${text} : ${outOfFive(mean(ratings))} (${ratings.length} notes)`)
    if (rows.length) sections.push(`Enquêtes auprès des ${label}\n${rows.join('\n')}`)
  }

  if (facts.enrollments.length) {
    sections.push(`Inscriptions (${facts.enrollments.length})\n${tally(facts.enrollments.map((e) => e.status))}`)
  }
  if (facts.complaints.length) {
    sections.push(
      `Réclamations (${facts.complaints.length})\nPar sujet : ${tally(facts.complaints.map((c) => c.category))}\nPar gravité : ${tally(
        facts.complaints.map((c) => c.severity),
      )}\nPar avancement : ${tally(facts.complaints.map((c) => c.status))}`,
    )
  }

  const actions = facts.actions.filter((a) => !mentionsHealth(a.title)).slice(0, 60)
  if (actions.length) {
    const rows = actions.map((a) => {
      const open = a.status === 'planifie' || a.status === 'en_cours'
      const details = [
        a.status ?? 'planifie',
        ...(a.due_date ? [`échéance ${a.due_date}${open && a.due_date < today ? ', dépassée' : ''}`] : []),
        ...(a.indicator_before ? [`avant : ${written(a.indicator_before, redact, 120)}`] : []),
        ...(a.indicator_after ? [`après : ${written(a.indicator_after, redact, 120)}`] : []),
      ].filter((detail) => !mentionsHealth(detail))
      return `- ${written(a.title, redact, 200)} (${details.join(' ; ')})`
    })
    sections.push(`Actions d’amélioration\n${rows.join('\n')}`)
  }

  if (sections.length === 0) return null

  const decisions = facts.previousDecisions.filter((d) => !mentionsHealth(d)).slice(0, 20)
  if (decisions.length) {
    sections.push(`Décisions de la revue précédente\n${decisions.map((d) => `- ${written(d, redact, 300)}`).join('\n')}`)
  }
  return `Nous sommes le ${today}. Données des douze derniers mois.\n\n${sections.join('\n\n')}`
}
