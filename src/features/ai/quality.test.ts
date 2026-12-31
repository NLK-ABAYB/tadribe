import { describe, expect, it } from 'vitest'
import {
  complaintPrompt,
  mentionsHealth,
  redactor,
  reviewPrompt,
  surveyPrompt,
  type ReviewFacts,
  type Survey,
} from '../../../supabase/functions/ai-assistant/quality'

const redact = redactor([
  { first_name: 'Hélène', last_name: 'Le Goff' },
  { first_name: 'Jean-Pierre', last_name: 'Claire' },
])

describe('redactor', () => {
  it.each([
    ['Merci à Hélène et à HELENE LE GOFF', 'Merci à [nom] et à [nom] LE [nom]'],
    ['Jean-Pierre parle trop vite', '[nom]-[nom] parle trop vite'],
    ['Une réponse claire', 'Une réponse claire'],
    ['Mme Inconnue était absente', 'Mme [nom] était absente'],
    ['Écrire à h.legoff@exemple.fr ou au 06 12 34 56 78', 'Écrire à [email] ou au [téléphone]'],
    ['Appeler le +33 6 12 34 56 78.', 'Appeler le [téléphone].'],
    ['14 heures pour 1200 euros en 2026', '14 heures pour 1200 euros en 2026'],
  ])('%s', (text, expected) => expect(redact(text)).toBe(expected))
})

it('spots health information, not ordinary words', () => {
  for (const text of ['Je suis en situation de handicap', 'Ma dyslexie', 'reconnue RQTH', 'en arrêt de travail']) {
    expect(mentionsHealth(text)).toBe(true)
  }
  for (const text of ['Le lien est invalide', 'Salle trop petite', 'La source du document']) {
    expect(mentionsHealth(text)).toBe(false)
  }
})

const survey: Survey = {
  eval_type: 'satisfaction_chaud',
  questions: [
    { id: 'a', text: 'Le rythme', type: 'rating', scale: 10 },
    { id: 'b', text: 'Vos remarques', type: 'text' },
  ],
  evaluation_responses: [
    { answers: { a: 4, b: 'Hélène va trop vite' } },
    { answers: { a: 10, b: 'Mon handicap n’a pas été pris en compte' } },
    { answers: { a: '', respondent_name: 'Zoé' } },
  ],
}

describe('surveyPrompt', () => {
  it('sends averages out of 5 and masked comments, without health information', () => {
    const { prompt, excluded } = surveyPrompt(survey, 'Excel', redact)!
    expect(prompt).toContain('Moyenne 3,5 / 5 (2 notes, dont 1 sous 3)')
    expect(prompt).toContain('- [nom] va trop vite')
    expect(prompt).not.toMatch(/handicap|Zoé|Hélène/)
    expect(excluded).toBe(1)
  })

  it('has nothing to analyse without answers', () => {
    expect(surveyPrompt({ ...survey, evaluation_responses: [] }, null, redact)).toBeNull()
  })
})

it('masks the complainant, even one unknown to the organization', () => {
  const prompt = complaintPrompt(
    {
      subject: 'Retard',
      description: 'Zoé Martin dit que la session a commencé en retard',
      category: 'organisation',
      severity: 'moyenne',
      complainant_type: 'beneficiaire',
      complainant_name: 'Zoé Martin',
    },
    redact,
  )
  expect(prompt).not.toMatch(/Zoé|Martin/)
  expect(prompt).toContain('a commencé en retard')
})

describe('reviewPrompt', () => {
  const nothing: ReviewFacts = { surveys: [], complaints: [], actions: [], enrollments: [], previousDecisions: ['x'] }

  it('needs figures', () => expect(reviewPrompt(nothing, '2026-12-31', redact)).toBeNull())

  it('sums up the year', () => {
    const prompt = reviewPrompt(
      {
        surveys: [survey, survey],
        complaints: [
          { category: 'materiel', severity: 'haute', status: 'ouvert' },
          { category: 'materiel', severity: 'faible', status: 'clos' },
        ],
        actions: [
          { title: 'Changer de salle', status: 'planifie', due_date: '2026-12-01', indicator_before: null, indicator_after: null },
          { title: 'Aménager pour un handicap', status: 'realise', due_date: null, indicator_before: null, indicator_after: null },
        ],
        enrollments: [{ status: 'termine' }, { status: 'abandonne' }],
        previousDecisions: ['Former Hélène'],
      },
      '2026-12-31',
      redact,
    )
    expect(prompt).toContain('- Le rythme : 3,5 / 5 (4 notes)')
    expect(prompt).toContain('Par sujet : materiel 2')
    expect(prompt).toContain('- Changer de salle (planifie ; échéance 2026-12-01, dépassée)')
    expect(prompt).toContain('- Former [nom]')
    expect(prompt).not.toContain('handicap')
  })
})
