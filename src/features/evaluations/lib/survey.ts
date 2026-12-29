import type { Json } from '@/types/supabase'

export interface Question {
  id: string
  text: string
  type: 'rating' | 'text' | 'choice'
  scale: number
  /** Choice questions only. The answer is the index of the chosen option. */
  options?: string[]
}

/** Index of the right option, by question id. Never sent to learners. */
export type AnswerKey = Record<string, number>

export type Answers = Record<string, string | number>

export const DEFAULT_SCALE = 5

export function parseQuestions(json: Json | undefined): Question[] {
  if (!Array.isArray(json)) return []
  return json.map((raw, index) => {
    const q = (raw ?? {}) as Record<string, unknown>
    return {
      id: typeof q.id === 'string' ? q.id : `q${index + 1}`,
      text: String(q.text ?? q.question ?? `Question ${index + 1}`),
      type: q.type === 'rating' || q.type === 'choice' ? q.type : 'text',
      scale: typeof q.scale === 'number' ? q.scale : DEFAULT_SCALE,
      ...(q.type === 'choice' && { options: Array.isArray(q.options) ? q.options.map(String) : [] }),
    }
  })
}

function answerOf(answers: Json, id: string): Json | undefined {
  return answers !== null && typeof answers === 'object' && !Array.isArray(answers) ? answers[id] : undefined
}

/** Ratings given to one question, brought back to a 0-5 scale. */
export function questionRatings(question: Question, answers: Json[]): number[] {
  if (question.type !== 'rating') return []
  return answers
    .map((a) => answerOf(a, question.id))
    .filter((value) => value !== undefined && value !== null && value !== '')
    .map((value) => (Number(value) / question.scale) * 5)
    .filter((value) => Number.isFinite(value))
}

export function questionTexts(question: Question, answers: Json[]): string[] {
  return answers
    .map((a) => answerOf(a, question.id))
    .filter((value) => value !== undefined && value !== null && value !== '')
    .map(String)
}

export function average(values: number[]): number | null {
  return values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null
}

export function responseRating(questions: Question[], answers: Json): number | null {
  return average(questions.flatMap((q) => questionRatings(q, [answers])))
}

/** Every respondent weighs the same, whatever the number of questions. */
export function surveySummary(
  surveys: { questions: Json; evaluation_responses?: { answers: Json }[] }[],
): { average: number | null; responses: number } {
  const ratings: number[] = []
  let responses = 0
  for (const survey of surveys) {
    const questions = parseQuestions(survey.questions)
    for (const response of survey.evaluation_responses ?? []) {
      responses += 1
      const rating = responseRating(questions, response.answers)
      if (rating !== null) ratings.push(rating)
    }
  }
  return { average: average(ratings), responses }
}

export function formatRating(rating: number): string {
  return `${rating.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / 5`
}

export function missingAnswers(questions: Question[], answers: Answers): Question[] {
  return questions.filter((q) => q.type !== 'text' && answers[q.id] === undefined)
}

export const isQuiz = (questions: Question[]) => questions.some((q) => q.type === 'choice')

export function choiceCounts(question: Question, answers: Json[]): number[] {
  const chosen = answers.map((a) => answerOf(a, question.id))
  return (question.options ?? []).map((_, index) => chosen.filter((value) => value === index).length)
}

export function formatScore(score: number): string {
  return `${score.toLocaleString('fr-FR', { maximumFractionDigits: 0 })} %`
}

export function isComplete(question: Question, key: AnswerKey): boolean {
  if (!question.text.trim()) return false
  if (question.type !== 'choice') return true
  const options = question.options ?? []
  return options.length >= 2 && options.every((o) => o.trim()) && key[question.id] !== undefined
}
