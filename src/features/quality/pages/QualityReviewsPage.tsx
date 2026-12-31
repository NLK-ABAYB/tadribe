import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus, UsersRound } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { useTeamMembers } from '@/features/settings/hooks/use-settings'
import { STAFF_ROLES, type UserRole } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { readLines, toLines } from '@/lib/lines'
import { Badge } from '@/components/ui/badge'
import { QualityReviewForm, type QualityReviewFormData } from '../components/QualityReviewForm'
import { REPRESENTED, useQualityReviews, useSaveQualityReview, type QualityReview } from '../hooks/use-quality-reviews'
import { useCreateImprovementAction, useImprovementActions } from '../hooks/use-registers'

export function QualityReviewsPage() {
  const { profile } = useAuthContext()
  const { data: reviews, isLoading, isError } = useQualityReviews()
  const { data: profiles } = useTeamMembers(profile?.organization_id)
  const { data: actions } = useImprovementActions()
  const saveReview = useSaveQualityReview()
  const createAction = useCreateImprovementAction()
  const [editing, setEditing] = useState<string | null>(null)

  const members = (profiles ?? []).filter((p) => STAFF_ROLES.includes(p.role as UserRole) || p.role === 'formateur')

  async function handleSubmit(data: QualityReviewFormData, review?: QualityReview) {
    if (!profile?.organization_id) return
    try {
      await saveReview.mutateAsync({
        ...(review && { id: review.id }),
        organization_id: profile.organization_id,
        created_by: review ? review.created_by : profile.id,
        kind: data.kind,
        external_participants: data.kind === 'conseil' ? toLines(data.external_participants) : [],
        represented: data.kind === 'conseil' ? data.represented : [],
        title: data.title,
        review_date: data.review_date,
        participants: data.participants,
        summary: data.summary || null,
        findings: toLines(data.findings),
        decisions: toLines(data.decisions),
      })
      toast.success('Revue enregistrée')
      setEditing(null)
    } catch {
      toast.error('La revue n’a pas été enregistrée')
    }
  }

  async function followUp(review: QualityReview, decision: string) {
    if (!profile?.organization_id) return
    try {
      await createAction.mutateAsync({
        organization_id: profile.organization_id,
        title: decision,
        description: `Décidé lors de : ${review.title} du ${formatDay(review.review_date)}`,
        source_type: 'revue',
        source_id: review.id,
        qualiopi_indicators: review.kind === 'conseil' ? [20, 32] : [32],
      })
      toast.success('Action ajoutée au plan d’amélioration')
    } catch {
      toast.error('L’action n’a pas été créée')
    }
  }

  function renderForm(review?: QualityReview) {
    return (
      <QualityReviewForm
        review={review}
        members={members}
        onSubmit={(data) => handleSubmit(data, review)}
        onCancel={() => setEditing(null)}
        isSubmitting={saveReview.isPending}
      />
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Revues qualité' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Revues qualité</h1>
          <p className="text-muted-foreground">Les réunions où vous analysez vos résultats et décidez des améliorations, conseil de perfectionnement compris</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="mr-2 h-4 w-4" />
          Nouvelle revue
        </Button>
      </div>

      {editing === 'new' && (
        <Card>
          <CardContent className="pt-6">{renderForm()}</CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les revues.</p>
      ) : !reviews?.length ? (
        editing !== 'new' && (
          <div className="flex flex-col items-center py-12 text-center">
            <UsersRound className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Aucune revue</h2>
            <p className="mt-1 text-sm text-muted-foreground">Prévoyez-en au moins une par an avant l’audit</p>
          </div>
        )
      ) : (
        <ul className="space-y-4">
          {reviews.map((review) => {
            const participants = [
              ...members.filter((m) => review.participants?.includes(m.id)).map((m) => `${m.first_name} ${m.last_name}`),
              ...review.external_participants,
            ]
            const findings = readLines(review.findings)
            const decisions = readLines(review.decisions)
            return (
              <li key={review.id}>
                <Card>
                  {editing === review.id ? (
                    <CardContent className="pt-6">{renderForm(review)}</CardContent>
                  ) : (
                    <>
                      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
                        <div>
                          <CardTitle className="text-lg">{review.title}</CardTitle>
                          {review.kind === 'conseil' && <Badge variant="secondary" className="my-1">Conseil de perfectionnement</Badge>}
                          <p className="text-sm text-muted-foreground">
                            {formatDay(review.review_date)}
                            {participants.length > 0 &&
                              `, avec ${participants.join(', ')}`}
                          </p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setEditing(review.id)}>Modifier</Button>
                      </CardHeader>
                      <CardContent className="space-y-4 text-sm">
                        {review.represented.length > 0 && (
                          <p>
                            <span className="font-medium">Représentés : </span>
                            {review.represented.map((r) => REPRESENTED[r as keyof typeof REPRESENTED].toLowerCase()).join(', ')}
                          </p>
                        )}
                        {review.summary && <p className="whitespace-pre-wrap">{review.summary}</p>}
                        {findings.length > 0 && (
                          <div>
                            <h3 className="font-medium">Constats</h3>
                            <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                              {findings.map((finding) => <li key={finding}>{finding}</li>)}
                            </ul>
                          </div>
                        )}
                        {decisions.length > 0 && (
                          <div>
                            <h3 className="font-medium">Décisions</h3>
                            <ul className="divide-y">
                              {decisions.map((decision) => (
                                <li key={decision} className="flex flex-wrap items-center justify-between gap-2 py-2">
                                  <span className="min-w-0 flex-1">{decision}</span>
                                  {actions?.some((a) => a.source_id === review.id && a.title === decision) ? (
                                    <Link to="/dashboard/ameliorations" className="text-primary hover:underline">
                                      Action suivie
                                    </Link>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled={!actions || createAction.isPending}
                                      onClick={() => followUp(review, decision)}
                                    >
                                      En faire une action
                                    </Button>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </CardContent>
                    </>
                  )}
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
