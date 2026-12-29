import { describe, expect, it } from 'vitest'
import { choiceCounts, formatRating, isComplete, missingAnswers, parseQuestions, questionTexts, responseRating, surveySummary } from './survey'

const questions = [
  { id: 'q1', text: 'Contenu', type: 'rating', scale: 5 },
  { id: 'q2', text: 'Formateur', type: 'rating', scale: 10 },
  { id: 'q3', text: 'Remarques', type: 'text' },
]
const parsed = parseQuestions(questions)

describe('parseQuestions', () => {
  it('treats questions without a type as free text and gives them an id', () => {
    expect(parseQuestions([{ text: 'Vos attentes ?' }])).toEqual([
      { id: 'q1', text: 'Vos attentes ?', type: 'text', scale: 5 },
    ])
    expect(parseQuestions(null)).toEqual([])
  })
})

describe('ratings', () => {
  it('brings every scale back to 5 and ignores free text', () => {
    expect(responseRating(parsed, { q1: 4, q2: 10, q3: '3 jours de plus' })).toBe(4.5)
  })
  it('has no rating when nothing was rated', () => {
    expect(responseRating(parsed, { q3: 'Rien' })).toBeNull()
  })
  it('averages respondents across surveys', () => {
    const summary = surveySummary([
      { questions, evaluation_responses: [{ answers: { q1: 5, q2: 10 } }, { answers: { q1: 3 } }] },
      { questions, evaluation_responses: [{ answers: { q3: 'ok' } }] },
      { questions },
    ])
    expect(summary).toEqual({ average: 4, responses: 3 })
    expect(formatRating(4.25)).toBe('4,3 / 5')
  })
  it('lists comments and unanswered ratings', () => {
    expect(questionTexts(parsed[2], [{ q3: 'Bien' }, { q3: '' }, {}])).toEqual(['Bien'])
    expect(missingAnswers(parsed, { q1: 3 }).map((q) => q.id)).toEqual(['q2'])
  })
})

describe('quiz', () => {
  const [quiz] = parseQuestions([{ id: 'c', text: 'Capitale ?', type: 'choice', options: ['Lyon', 'Paris'] }])

  it('counts each option and requires an answer', () => {
    expect(choiceCounts(quiz, [{ c: 1 }, { c: 1 }, { c: 0 }, {}])).toEqual([1, 2])
    expect(missingAnswers([quiz], {})).toEqual([quiz])
    expect(missingAnswers([quiz], { c: 0 })).toEqual([])
  })

  it('never counts as a satisfaction rating', () => {
    expect(responseRating([quiz], { c: 1 })).toBeNull()
  })

  it('needs two filled options and a right answer', () => {
    expect(isComplete(quiz, { c: 0 })).toBe(true)
    expect(isComplete(quiz, {})).toBe(false)
    expect(isComplete({ ...quiz, options: ['Lyon', ' '] }, { c: 0 })).toBe(false)
  })
})
