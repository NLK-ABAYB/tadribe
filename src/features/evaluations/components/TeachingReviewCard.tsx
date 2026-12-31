import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useSaveTeachingReview, useTeachingReviews } from '../hooks/use-teaching-reviews'

interface TeachingReviewCardProps {
  evaluation: Pick<Tables<'evaluations'>, 'id' | 'organization_id'> & { session_id: string }
}

export function TeachingReviewCard({ evaluation }: TeachingReviewCardProps) {
  const { data: reviews, isLoading, isError } = useTeachingReviews(evaluation.session_id)
  const saveReview = useSaveTeachingReview()
  const [editing, setEditing] = useState(false)
  const review = reviews?.find((r) => r.evaluation_id === evaluation.id)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const participants = String(values.get('participants')).trim()
    const summary = String(values.get('summary')).trim()
    if (!participants || !summary) {
      toast.error('Indiquez les personnes informées et la synthèse')
      return
    }
    try {
      await saveReview.mutateAsync({
        organization_id: evaluation.organization_id,
        evaluation_id: evaluation.id,
        session_id: evaluation.session_id,
        shared_on: String(values.get('shared_on')),
        participants,
        summary,
      })
      toast.success('Partage enregistré')
      setEditing(false)
    } catch {
      toast.error('Le partage n’a pas été enregistré')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Partage avec les formateurs</CardTitle>
        {!editing && reviews && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>{review ? 'Modifier' : 'Noter le partage'}</Button>
        )}
      </CardHeader>
      <CardContent className="text-sm">
        {isError ? (
          <p className="text-destructive">Impossible de charger le partage.</p>
        ) : isLoading ? null : editing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
              <div className="space-y-2">
                <Label htmlFor="shared-on">Date *</Label>
                <Input id="shared-on" name="shared_on" type="date" required max={toIsoDay(new Date())} defaultValue={review?.shared_on ?? toIsoDay(new Date())} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="shared-with">Personnes informées *</Label>
                <Input id="shared-with" name="participants" required defaultValue={review?.participants} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="shared-summary">Synthèse et décisions *</Label>
              <Textarea id="shared-summary" name="summary" required defaultValue={review?.summary} />
              <p className="text-muted-foreground">
                Le formateur de la session lit cette synthèse, pas les réponses. N’y citez aucun apprenant.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saveReview.isPending}>Enregistrer</Button>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>Annuler</Button>
            </div>
          </form>
        ) : review ? (
          <div className="space-y-2">
            <p className="text-muted-foreground">Le {formatDay(review.shared_on)}, avec {review.participants}</p>
            <p className="whitespace-pre-wrap">{review.summary}</p>
          </div>
        ) : (
          <p className="text-muted-foreground">
            Présentez les résultats aux formateurs, puis notez ici ce que vous avez décidé (Ind. 33).
          </p>
        )}
      </CardContent>
    </Card>
  )
}
