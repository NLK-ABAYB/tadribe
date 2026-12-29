import { useState } from 'react'
import { CheckCircle2, Loader2, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { EVAL_TYPES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useAuthContext } from '@/features/auth/auth-context'
import { SurveyForm } from '@/features/evaluations/components/SurveyForm'
import { useSubmitResponse } from '@/features/evaluations/hooks/use-evaluations'
import { formatScore, isQuiz, parseQuestions, responseRating, type Answers, type Question } from '@/features/evaluations/lib/survey'
import { useMyBeneficiaryProfile, useMyEvaluations } from '../hooks/use-my-enrollments'

export function LearnerEvaluationsPage() {
  const { user } = useAuthContext()
  const { data: beneficiary, isLoading: benefLoading } = useMyBeneficiaryProfile(user?.id)
  const { data: evaluations, isLoading: evalsLoading } = useMyEvaluations(beneficiary?.id)
  const submitResponse = useSubmitResponse()
  const [activeId, setActiveId] = useState<string | null>(null)
  const today = toIsoDay(new Date())

  async function handleSubmit(evaluationId: string, questions: Question[], answers: Answers) {
    if (!beneficiary) return
    try {
      await submitResponse.mutateAsync({
        evaluation_id: evaluationId,
        beneficiary_id: beneficiary.id,
        respondent_type: 'beneficiaire',
        answers,
        score: responseRating(questions, answers),
      })
      toast.success('Merci, vos réponses sont enregistrées')
      setActiveId(null)
    } catch {
      toast.error('Vos réponses n’ont pas été enregistrées. Réessayez dans un instant.')
    }
  }

  if (benefLoading || evalsLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Mes évaluations</h1>
        <p className="text-muted-foreground">Quiz, positionnement et questionnaires de satisfaction</p>
      </div>

      {!evaluations?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Star className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucune évaluation</h2>
          <p className="mt-1 text-sm text-muted-foreground">Les évaluations de vos formations apparaîtront ici</p>
        </div>
      ) : (
        <div className="space-y-4">
          {evaluations.map((evaluation) => {
            const questions = parseQuestions(evaluation.questions)
            const expired = evaluation.deadline_date !== null && evaluation.deadline_date < today
            return (
              <Card key={evaluation.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{evaluation.title}</CardTitle>
                      {evaluation.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{evaluation.description}</p>
                      )}
                    </div>
                    <Badge variant="secondary">{EVAL_TYPES[evaluation.eval_type]}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  {evaluation.answered ? (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      Vous avez répondu, merci
                      {isQuiz(questions) && evaluation.score !== null && (
                        <strong className="font-semibold text-foreground">Résultat : {formatScore(evaluation.score)}</strong>
                      )}
                    </p>
                  ) : questions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Ce questionnaire est en préparation</p>
                  ) : expired ? (
                    <p className="text-sm text-muted-foreground">Terminé depuis le {formatDay(evaluation.deadline_date)}</p>
                  ) : activeId === evaluation.id ? (
                    <div className="border-t pt-4">
                      <SurveyForm
                        questions={questions}
                        onSubmit={(answers) => handleSubmit(evaluation.id, questions, answers)}
                        onCancel={() => setActiveId(null)}
                        isSubmitting={submitResponse.isPending}
                      />
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                      <Button variant="outline" size="sm" onClick={() => setActiveId(evaluation.id)}>
                        Répondre
                      </Button>
                      {evaluation.deadline_date && <span>Avant le {formatDay(evaluation.deadline_date)}</span>}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
