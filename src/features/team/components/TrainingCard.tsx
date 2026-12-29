import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { STAFF_TRAINING_TYPES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useCreateStaffTraining, useStaffTraining } from '../hooks/use-team'
import { MemberSelect } from './MemberSelect'

export function TrainingCard({ members, canEdit }: { members: Tables<'profiles'>[]; canEdit: boolean }) {
  const { profile } = useAuthContext()
  const { data: trainings, isLoading, isError } = useStaffTraining()
  const createTraining = useCreateStaffTraining()
  const [adding, setAdding] = useState(false)

  const nameOf = (id: string) => {
    const member = members.find((m) => m.id === id)
    return member ? `${member.first_name} ${member.last_name}` : 'Ancien membre'
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    const start = text('start_date')
    const end = text('end_date')
    if (start && end && end < start) {
      toast.error('La date de fin précède la date de début')
      return
    }
    try {
      await createTraining.mutateAsync({
        organization_id: profile.organization_id,
        profile_id: String(values.get('profile_id')),
        title: text('title') ?? '',
        training_type: text('training_type'),
        provider: text('provider'),
        start_date: start,
        end_date: end,
        duration_hours: text('duration_hours') ? Number(text('duration_hours')) : null,
      })
      toast.success('Formation enregistrée')
      setAdding(false)
    } catch {
      toast.error('La formation n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">Formations suivies ou prévues</CardTitle>
        {canEdit && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {adding && (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <MemberSelect id="training-member" members={members} />
              <div className="space-y-2">
                <Label htmlFor="training-type">Type</Label>
                <Select id="training-type" name="training_type">
                  {Object.entries(STAFF_TRAINING_TYPES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="training-title">Intitulé *</Label>
                <Input id="training-title" name="title" required pattern=".*\S.*" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="training-provider">Organisme ou intervenant</Label>
                <Input id="training-provider" name="provider" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="training-start">Début *</Label>
                <Input id="training-start" name="start_date" type="date" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="training-end">Fin</Label>
                <Input id="training-end" name="end_date" type="date" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="training-hours">Durée (heures)</Label>
                <Input id="training-hours" name="duration_hours" type="number" min="0" max="99999" step="0.5" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={createTraining.isPending}>
                {createTraining.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            </div>
          </form>
        )}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les formations de l’équipe.</p>
        ) : !trainings?.length ? (
          <p className="text-sm text-muted-foreground">
            Aucune formation. Notez aussi les webinaires et les échanges de pratiques : ils comptent pour l’indicateur 22.
          </p>
        ) : (
          <ul className="divide-y text-sm">
            {trainings.map((t) => (
              <li key={t.id} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{t.title}</p>
                  <p className="text-muted-foreground">
                    {[
                      nameOf(t.profile_id),
                      STAFF_TRAINING_TYPES[t.training_type as keyof typeof STAFF_TRAINING_TYPES],
                      t.provider,
                      t.duration_hours && `${t.duration_hours.toLocaleString('fr-FR')} h`,
                    ].filter(Boolean).join(', ')}
                  </p>
                </div>
                <span className="text-muted-foreground">
                  {(t.start_date ?? '') > toIsoDay(new Date()) && 'Prévue le '}
                  {formatDay(t.start_date)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
