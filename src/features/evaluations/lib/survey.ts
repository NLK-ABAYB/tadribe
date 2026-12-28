import type { Json } from '@/types/supabase'

export interface Question {
  id: string
  text: string
  type: 'rating' | 'text'
  scale: number
}

export type Answers = Record<string, string | number>

export const DEFAULT_SCALE = 5

export function parseQuestions(json: Json | undefined): Question[] {
  if (!Array.isArray(json)) return []
  return json.map((raw, index) => {
    const q = (raw ?? {}) as Record<string, unknown>
    return {
      id: typeof q.id === 'string' ? q.id : `q${index + 1}`,
      text: String(q.text ?? q.question ?? `Question ${index + 1}`),
      type: q.type === 'rating' ? 'rating' : 'text',
      scale: typeof q.scale === 'number' ? q.scale : DEFAULT_SCALE,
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

export function missingRatings(questions: Question[], answers: Answers): Question[] {
  return questions.filter((q) => q.type === 'rating' && answers[q.id] === undefined)
}
