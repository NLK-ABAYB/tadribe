import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useAddUnavailability, useRemoveUnavailability, useTrainerUnavailabilities } from '../hooks/use-unavailabilities'

export function UnavailabilityCard({ trainerId }: { trainerId: string }) {
  const { profile } = useAuthContext()
  const { data: periods, isError } = useTrainerUnavailabilities(trainerId, toIsoDay(new Date()))
  const addPeriod = useAddUnavailability()
  const removePeriod = useRemoveUnavailability()
  const [start, setStart] = useState('')

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const form = event.currentTarget
    const values = new FormData(form)
    try {
      await addPeriod.mutateAsync({
        organization_id: profile.organization_id,
        trainer_id: trainerId,
        start_date: start,
        end_date: String(values.get('end')) || start,
        reason: String(values.get('reason')).trim() || null,
      })
      form.reset()
      setStart('')
    } catch {
      toast.error('L’indisponibilité n’a pas été enregistrée')
    }
  }

  async function handleRemove(id: string) {
    try {
      await removePeriod.mutateAsync(id)
    } catch {
      toast.error('L’indisponibilité n’a pas été retirée')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Indisponibilités</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {isError ? (
          <p className="text-destructive">Impossible de charger les indisponibilités.</p>
        ) : periods?.length === 0 ? (
          <p className="text-muted-foreground">Aucune indisponibilité à venir.</p>
        ) : (
          <ul className="divide-y">
            {periods?.map((period) => (
              <li key={period.id} className="flex items-center justify-between gap-2 py-1">
                <span>
                  {period.start_date === period.end_date
                    ? `Le ${formatDay(period.start_date)}`
                    : `Du ${formatDay(period.start_date)} au ${formatDay(period.end_date)}`}
                  {period.reason && <span className="text-muted-foreground"> ({period.reason})</span>}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={removePeriod.isPending}
                  aria-label={`Retirer l’indisponibilité du ${formatDay(period.start_date)}`}
                  onClick={() => handleRemove(period.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <form onSubmit={handleAdd} className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="away-start">Du *</Label>
            <Input id="away-start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="away-end">Au</Label>
            <Input id="away-end" name="end" type="date" min={start || undefined} />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="away-reason">Précision (sans détail médical)</Label>
            <Input id="away-reason" name="reason" maxLength={100} placeholder="ex : congés" />
          </div>
          <div>
            <Button type="submit" variant="outline" size="sm" disabled={addPeriod.isPending}>Ajouter</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
