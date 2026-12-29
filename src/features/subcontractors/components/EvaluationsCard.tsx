import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { useSessions } from '@/features/sessions/hooks/use-sessions'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useCreateSubcontractorEvaluation, useSubcontractorEvaluations } from '../hooks/use-subcontractors'

const SCORES = { 5: 'Très satisfaisant', 4: 'Satisfaisant', 3: 'Correct', 2: 'Insuffisant', 1: 'Très insuffisant' }

export function EvaluationsCard({ subcontractorId }: { subcontractorId: string }) {
  const { profile } = useAuthContext()
  const { data: evaluations, isError } = useSubcontractorEvaluations(subcontractorId)
  const { data: sessions } = useSessions()
  const createEvaluation = useCreateSubcontractorEvaluation()
  const [adding, setAdding] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    try {
      await createEvaluation.mutateAsync({
        subcontractor_id: subcontractorId,
        session_id: String(values.get('session_id')) || null,
        evaluated_at: String(values.get('evaluated_at')),
        score: Number(values.get('score')),
        comment: String(values.get('comment')).trim() || null,
        evaluated_by: profile?.id ?? null,
      })
      toast.success('Évaluation enregistrée')
      setAdding(false)
    } catch {
      toast.error('L’évaluation n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Évaluation des prestations</CardTitle>
        {!adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Évaluer
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {adding && (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="evaluation-session">Session</Label>
                <Select id="evaluation-session" name="session_id">
                  <option value="">Sans session précise</option>
                  {sessions?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.formations?.title ?? 'Session'} ({formatDay(s.start_date)})
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="evaluation-date">Date</Label>
                <Input id="evaluation-date" name="evaluated_at" type="date" required defaultValue={toIsoDay(new Date())} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="evaluation-score">Appréciation</Label>
                <Select id="evaluation-score" name="score" defaultValue={4}>
                  {([5, 4, 3, 2, 1] as const).map((score) => (
                    <option key={score} value={score}>{score} / 5, {SCORES[score].toLowerCase()}</option>
                  ))}
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="evaluation-comment">Commentaire</Label>
              <Textarea id="evaluation-comment" name="comment" placeholder="Pédagogie, ponctualité, documents remis…" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={createEvaluation.isPending}>
                {createEvaluation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            </div>
          </form>
        )}
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger les évaluations.</p>
        ) : !evaluations?.length ? (
          <p className="text-sm text-muted-foreground">Aucune évaluation. Notez chaque prestation une fois la session terminée.</p>
        ) : (
          <ul className="divide-y text-sm">
            {evaluations.map((evaluation) => (
              <li key={evaluation.id} className="space-y-1 py-3">
                <div className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">
                    {evaluation.score} / 5
                    {evaluation.sessions?.formations?.title && `, ${evaluation.sessions.formations.title}`}
                  </span>
                  <span className="text-muted-foreground">{formatDay(evaluation.evaluated_at)}</span>
                </div>
                {evaluation.comment && <p className="whitespace-pre-wrap text-muted-foreground">{evaluation.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
