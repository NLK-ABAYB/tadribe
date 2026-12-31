import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { MILESTONES, SITUATIONS } from './insertion'
import { useOutcomes, useSaveOutcome } from './use-insertion'

export function OutcomesCard({ enrollmentId }: { enrollmentId: string }) {
  const { profile } = useAuthContext()
  const { data: outcomes, isLoading, isError } = useOutcomes(enrollmentId)
  const saveOutcome = useSaveOutcome()
  const [editing, setEditing] = useState<number | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>, months: number) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const related = String(values.get('related'))
    try {
      await saveOutcome.mutateAsync({
        organization_id: profile.organization_id,
        enrollment_id: enrollmentId,
        months,
        answered_on: String(values.get('answered_on')),
        situation: String(values.get('situation')),
        related: related ? related === 'oui' : null,
        comment: String(values.get('comment')).trim() || null,
      })
      toast.success('Situation enregistrée')
      setEditing(null)
    } catch {
      toast.error('La situation n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Après la formation (Ind. 29)</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger le suivi.</p>
        ) : (
          <ul className="divide-y text-sm">
            {MILESTONES.map((months) => {
              const outcome = outcomes?.find((o) => o.months === months)
              if (editing === months) {
                return (
                  <li key={months} className="py-3">
                    <form onSubmit={(event) => handleSubmit(event, months)} className="space-y-4 rounded-lg border p-4">
                      <p className="font-medium">Situation à {months} mois</p>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="outcome-situation">Situation *</Label>
                          <Select id="outcome-situation" name="situation" defaultValue={outcome?.situation ?? 'emploi_durable'}>
                            {Object.entries(SITUATIONS).map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="outcome-related">En lien avec la formation</Label>
                          <Select
                            id="outcome-related"
                            name="related"
                            defaultValue={outcome?.related == null ? '' : outcome.related ? 'oui' : 'non'}
                          >
                            <option value="">Non précisé</option>
                            <option value="oui">Oui</option>
                            <option value="non">Non</option>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="outcome-date">Date du contact *</Label>
                          <Input
                            id="outcome-date"
                            name="answered_on"
                            type="date"
                            required
                            defaultValue={outcome?.answered_on ?? toIsoDay(new Date())}
                          />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="outcome-comment">Précisions</Label>
                          <Input
                            id="outcome-comment"
                            name="comment"
                            placeholder="Métier, employeur, école"
                            defaultValue={outcome?.comment ?? ''}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="submit" disabled={saveOutcome.isPending}>Enregistrer</Button>
                        <Button type="button" variant="outline" onClick={() => setEditing(null)}>Annuler</Button>
                      </div>
                    </form>
                  </li>
                )
              }
              return (
                <li key={months} className="flex items-center justify-between gap-4 py-2">
                  <div>
                    <p className="font-medium">À {months} mois</p>
                    <p className="text-muted-foreground">
                      {outcome
                        ? `${SITUATIONS[outcome.situation as keyof typeof SITUATIONS]}${outcome.comment ? `, ${outcome.comment}` : ''} (${formatDay(outcome.answered_on)})`
                        : 'Pas encore demandé'}
                    </p>
                  </div>
                  {editing === null && (
                    <Button size="sm" variant="outline" onClick={() => setEditing(months)}>
                      {outcome ? 'Modifier' : 'Noter'}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
