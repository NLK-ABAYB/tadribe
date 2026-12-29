import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { missingAnswers, type Answers, type Question } from '../lib/survey'

interface SurveyFormProps {
  questions: Question[]
  onSubmit: (answers: Answers) => Promise<void>
  onCancel?: () => void
  isSubmitting: boolean
  /** Lets companies and funders sign their answer. */
  askName?: boolean
}

export function SurveyForm({ questions, onSubmit, onCancel, isSubmitting, askName }: SurveyFormProps) {
  const [answers, setAnswers] = useState<Answers>({})
  const [submitted, setSubmitted] = useState(false)
  const missing = missingAnswers(questions, answers)

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (missing.length === 0) onSubmit(answers)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {questions.map((q) =>
        q.type === 'rating' ? (
          <fieldset key={q.id} className="space-y-2">
            <legend className="text-sm font-medium">{q.text}</legend>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: q.scale }, (_, i) => i + 1).map((value) => (
                <label
                  key={value}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border bg-card text-sm font-medium transition-colors hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2"
                >
                  <input
                    type="radio"
                    name={q.id}
                    value={value}
                    className="sr-only"
                    checked={answers[q.id] === value}
                    onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: value }))}
                  />
                  {value}
                </label>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">1 : pas du tout d’accord, {q.scale} : tout à fait d’accord</p>
            {submitted && missing.includes(q) && <p className="text-sm text-destructive">Choisissez une note</p>}
          </fieldset>
        ) : q.type === 'choice' ? (
          <fieldset key={q.id} className="space-y-2">
            <legend className="text-sm font-medium">{q.text}</legend>
            {q.options?.map((option, index) => (
              <label
                key={index}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border bg-card px-3 py-2 text-sm transition-colors hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-accent"
              >
                <input
                  type="radio"
                  name={q.id}
                  value={index}
                  className="h-4 w-4 shrink-0"
                  checked={answers[q.id] === index}
                  onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: index }))}
                />
                {option}
              </label>
            ))}
            {submitted && missing.includes(q) && <p className="text-sm text-destructive">Choisissez une réponse</p>}
          </fieldset>
        ) : (
          <div key={q.id} className="space-y-2">
            <label htmlFor={q.id} className="text-sm font-medium">{q.text}</label>
            <Textarea
              id={q.id}
              maxLength={2000}
              value={answers[q.id] ?? ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
            />
          </div>
        ),
      )}
      {askName && (
        <div className="space-y-2">
          <label htmlFor="respondent_name" className="text-sm font-medium">Votre nom ou votre organisme (facultatif)</label>
          <Input
            id="respondent_name"
            maxLength={200}
            value={answers.respondent_name ?? ''}
            onChange={(e) => setAnswers((prev) => ({ ...prev, respondent_name: e.target.value }))}
          />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Envoyer mes réponses
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Annuler
          </Button>
        )}
      </div>
    </form>
  )
}
