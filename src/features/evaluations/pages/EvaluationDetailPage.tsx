import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { EVAL_TYPES } from '@/lib/constants'
import { useRole } from '@/lib/hooks/use-role'
import type { EvalType } from '@/lib/types/database'
import { LinkQRCode } from '@/components/shared/LinkQRCode'
import type { ActionProposal } from '@/features/ai/hooks/use-ai'
import { AnalysisCard } from '../components/AnalysisCard'
import { ImprovementsCard } from '../components/ImprovementsCard'
import { QuestionEditor } from '../components/QuestionEditor'
import { QuestionResults } from '../components/QuestionResults'
import { SurveyRecipientsCard } from '../components/SurveyRecipientsCard'
import { TeachingReviewCard } from '../components/TeachingReviewCard'
import {
  useAnalysis,
  useAnswerKey,
  useEvaluation,
  useEvaluationResponses,
  useSaveQuiz,
  useUpdateEvaluation,
} from '../hooks/use-evaluations'
import {
  average as averageOf, formatRating, formatScore, hasPublicLink, isOneOf, isQuiz, STAKEHOLDER_SURVEYS, TEACHING_SURVEY,
  TRAINEE_SURVEYS, parseQuestions, responseRating, surveySummary, type AnswerKey, type Question,
} from '../lib/survey'

const SHARING_HINTS: Partial<Record<EvalType, string>> = {
  satisfaction_chaud: 'Projetez ce QR code en fin de formation ou envoyez le lien aux participants.',
  satisfaction_froid: 'Envoyez ce lien aux participants environ trois mois après la formation.',
  satisfaction_entreprise: 'Ce lien est destiné aux entreprises des participants. Chacune peut répondre une fois.',
  satisfaction_financeur: 'Envoyez ce lien aux financeurs de la session. Une réponse est acceptée par dossier.',
  evaluation_enseignements: 'Envoyez ce lien aux apprentis en cours d’année, puis en fin de parcours. Les formateurs n’y ont pas accès.',
}

const RESPONDENTS: Record<string, string> = {
  beneficiaire: 'Stagiaire',
  entreprise: 'Entreprise',
  financeur: 'Financeur',
}

const formatNullable = (rating: number | null) => (rating === null ? '—' : formatRating(rating))

export function EvaluationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: evaluation, isLoading } = useEvaluation(id)
  const { data: responses } = useEvaluationResponses(id)
  const { data: answerKey } = useAnswerKey(id)
  const { data: analysis } = useAnalysis(id)
  const { isStaff } = useRole(useAuthContext().profile)
  const [proposals, setProposals] = useState<ActionProposal[]>([])
  const updateEvaluation = useUpdateEvaluation()
  const saveQuiz = useSaveQuiz()

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!evaluation) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Évaluation introuvable</p>
      </div>
    )
  }

  const questions = parseQuestions(evaluation.questions)
  const { average } = surveySummary([{ questions: evaluation.questions, evaluation_responses: responses }])
  const quiz = isQuiz(questions)
  const averageScore = averageOf((responses ?? []).flatMap((r) => (r.score === null ? [] : [r.score])))
  const hasResponses = (responses?.length ?? 0) > 0
  const isSurvey = hasPublicLink(evaluation.eval_type)
  const isTeaching = evaluation.eval_type === TEACHING_SURVEY
  const surveyUrl = `${window.location.origin}/satisfaction/${evaluation.public_token}`

  async function save(updates: Parameters<typeof updateEvaluation.mutateAsync>[0], message: string) {
    try {
      await updateEvaluation.mutateAsync(updates)
      toast.success(message)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La modification n’a pas été enregistrée')
    }
  }

  async function handleSaveQuestions(list: Question[], key: AnswerKey) {
    try {
      await saveQuiz.mutateAsync({ id: id!, questions: list, answerKey: key })
      toast.success('Questions enregistrées')
    } catch {
      toast.error('Les questions n’ont pas été enregistrées. Elles ne sont plus modifiables après la première réponse.')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Évaluations', href: '/dashboard/evaluations' }, { label: evaluation.title }]} />
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-3xl font-semibold tracking-tight">{evaluation.title}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge>{EVAL_TYPES[evaluation.eval_type]}</Badge>
            {evaluation.sessions?.formations?.title && (
              <span className="text-sm text-muted-foreground">{evaluation.sessions.formations.title}</span>
            )}
            {!evaluation.is_active && <Badge variant="outline">Inactif</Badge>}
          </div>
        </div>
        <Button
          variant="outline"
          disabled={updateEvaluation.isPending}
          onClick={() =>
            save(
              { id: evaluation.id, is_active: !evaluation.is_active },
              evaluation.is_active ? 'Questionnaire fermé' : 'Questionnaire ouvert',
            )
          }
        >
          {evaluation.is_active ? 'Fermer le questionnaire' : 'Rouvrir le questionnaire'}
        </Button>
      </div>

      {isSurvey && evaluation.is_active && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recueillir les avis</CardTitle>
          </CardHeader>
          <CardContent>
            {!evaluation.session_id ? (
              <p className="text-sm text-muted-foreground">
                Ce questionnaire n’est lié à aucune session. Créez-en un depuis une session pour obtenir un lien à partager.
              </p>
            ) : questions.length === 0 ? (
              <p className="text-sm text-muted-foreground">Ajoutez des questions pour obtenir le lien à partager.</p>
            ) : (
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <LinkQRCode url={surveyUrl} size={150} filename="satisfaction.png" />
                <p className="max-w-prose text-sm text-muted-foreground">
                  {SHARING_HINTS[evaluation.eval_type]}{' '}
                  {isOneOf(STAKEHOLDER_SURVEYS, evaluation.eval_type)
                    ? 'Aucun compte n’est nécessaire et chacun peut indiquer son nom ou rester anonyme.'
                    : 'Les réponses sont anonymes et ne demandent pas de compte.'}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {isStaff && isSurvey && evaluation.is_active && evaluation.session_id && questions.length > 0 &&
        evaluation.eval_type !== 'satisfaction_financeur' && (
          <SurveyRecipientsCard evaluationId={evaluation.id} responses={responses?.length ?? 0} />
        )}

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium text-muted-foreground uppercase">Réponses</p>
            <p className="text-2xl font-bold">{responses?.length ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium text-muted-foreground uppercase">Note moyenne</p>
            <p className="text-2xl font-bold">{quiz ? (averageScore === null ? '—' : formatScore(averageScore)) : formatNullable(average)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-xs font-medium text-muted-foreground uppercase">Questions</p>
            <p className="text-2xl font-bold">{questions.length}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Informations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {evaluation.description && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Description</p>
                <p className="text-sm">{evaluation.description}</p>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Date prévue</p>
                <p className="text-sm">{evaluation.scheduled_date ? new Date(evaluation.scheduled_date).toLocaleDateString('fr-FR') : '—'}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Date limite</p>
                <p className="text-sm">{evaluation.deadline_date ? new Date(evaluation.deadline_date).toLocaleDateString('fr-FR') : '—'}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{hasResponses ? 'Résultats par question' : 'Questions'}</CardTitle>
          </CardHeader>
          <CardContent>
            {responses === undefined || answerKey === undefined ? null : hasResponses ? (
              <QuestionResults questions={questions} answers={responses.map((r) => r.answers)} answerKey={answerKey} />
            ) : (
              <QuestionEditor
                key={evaluation.id}
                questions={questions}
                answerKey={answerKey}
                allowChoice={!isSurvey}
                allowTrainer={isOneOf(TRAINEE_SURVEYS, evaluation.eval_type)}
                isSaving={saveQuiz.isPending}
                onSave={handleSaveQuestions}
              />
            )}
          </CardContent>
        </Card>
      </div>

      {isSurvey && !isTeaching && hasResponses && analysis !== undefined && (
        <AnalysisCard key={evaluation.id} evaluationId={evaluation.id} analysis={analysis} onProposals={setProposals} />
      )}

      {isTeaching && hasResponses && evaluation.session_id && (
        <TeachingReviewCard evaluation={{ ...evaluation, session_id: evaluation.session_id }} />
      )}

      {isSurvey && hasResponses && (
        <ImprovementsCard
          evaluation={evaluation}
          questions={questions}
          answers={responses!.map((r) => r.answers)}
          proposals={proposals}
        />
      )}

      {/* Responses */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Réponses ({responses?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {responses?.length ? (
            <div className="overflow-x-auto rounded-lg border bg-card">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50">
                    <th className="px-4 py-2 text-left text-sm font-medium">Répondant</th>
                    <th className="px-4 py-2 text-left text-sm font-medium">Type</th>
                    <th className="px-4 py-2 text-left text-sm font-medium">Score</th>
                    <th className="px-4 py-2 text-left text-sm font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {responses.map((r) => (
                    <tr key={r.id} className="border-b last:border-0">
                      <td className="px-4 py-2 text-sm">
                        {r.is_anonymous
                          ? 'Anonyme'
                          : r.beneficiaries
                            ? `${r.beneficiaries.first_name} ${r.beneficiaries.last_name}`
                            : r.respondent_name ?? '—'}
                      </td>
                      <td className="px-4 py-2 text-sm text-muted-foreground">
                        {(r.respondent_type && RESPONDENTS[r.respondent_type]) ?? '—'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-sm font-medium">
                        {quiz
                          ? r.score === null ? '—' : formatScore(r.score)
                          : formatNullable(responseRating(questions, r.answers))}
                      </td>
                      <td className="px-4 py-2 text-sm text-muted-foreground">
                        {r.submitted_at ? new Date(r.submitted_at).toLocaleDateString('fr-FR') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">Aucune réponse reçue</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Liens rapides</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {evaluation.session_id && (
            <Link to={`/dashboard/sessions/${evaluation.session_id}`}>
              <Button variant="outline" size="sm">Session associée</Button>
            </Link>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
