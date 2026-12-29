import type { Json } from '@/types/supabase'
import { average, choiceCounts, formatRating, questionRatings, questionTexts, type AnswerKey, type Question } from '../lib/survey'

interface QuestionResultsProps {
  questions: Question[]
  answers: Json[]
  answerKey?: AnswerKey
}

export function QuestionResults({ questions, answers, answerKey = {} }: QuestionResultsProps) {
  return (
    <ul className="space-y-4">
      {questions.map((q) => {
        if (q.type === 'text') {
          const texts = questionTexts(q, answers)
          return (
            <li key={q.id} className="space-y-1 text-sm">
              <p>{q.text}</p>
              {texts.length ? (
                <ul className="space-y-1 text-muted-foreground">
                  {texts.map((text, i) => (
                    <li key={i} className="whitespace-pre-wrap rounded-md bg-muted/50 px-3 py-2">{text}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground">Aucun commentaire</p>
              )}
            </li>
          )
        }
        if (q.type === 'choice') {
          const counts = choiceCounts(q, answers)
          return (
            <li key={q.id} className="space-y-1 text-sm">
              <p>{q.text}</p>
              <ul className="space-y-1">
                {q.options?.map((option, index) => (
                  <li key={index} className="flex justify-between gap-4 rounded-md bg-muted/50 px-3 py-2">
                    <span>
                      {option}
                      {answerKey[q.id] === index && <span className="font-semibold text-primary"> (bonne réponse)</span>}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {counts[index]} réponse{counts[index] > 1 ? 's' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          )
        }
        const rating = average(questionRatings(q, answers))
        return (
          <li key={q.id} className="space-y-1 text-sm">
            <div className="flex justify-between gap-4">
              <span>{q.text}</span>
              <span className="shrink-0 font-medium">{rating === null ? '—' : formatRating(rating)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${((rating ?? 0) / 5) * 100}%` }} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
