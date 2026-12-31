import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useSaveVisit, useVisits, type Visit } from '../hooks/use-apprenticeship'
import { hasReport, VISIT_TYPES } from '../lib/apprenticeship'

const typeLabel = (type: string | null) => VISIT_TYPES[type as keyof typeof VISIT_TYPES] ?? 'Visite'

export function VisitsCard({ enrollmentId }: { enrollmentId: string }) {
  const { profile, role } = useAuthContext()
  const { data: visits, isLoading, isError } = useVisits(enrollmentId)
  const saveVisit = useSaveVisit()
  const [editing, setEditing] = useState<string | null>(null)
  const today = toIsoDay(new Date())
  const writes = role.isStaff || role.role === 'formateur'

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    try {
      await saveVisit.mutateAsync({
        ...(id && { id }),
        organization_id: profile.organization_id,
        enrollment_id: enrollmentId,
        visit_date: String(values.get('visit_date')),
        visit_type: String(values.get('visit_type')),
        apprentice_present: values.has('apprentice_present'),
        tutor_present: values.has('tutor_present'),
        summary: text('summary'),
        next_actions: text('next_actions'),
      })
      toast.success('Visite enregistrée')
      setEditing(null)
    } catch {
      toast.error('La visite n’a pas été enregistrée')
    }
  }

  const form = (visit?: Visit) => (
    <VisitForm
      visit={visit}
      isSubmitting={saveVisit.isPending}
      onSubmit={(event) => handleSubmit(event, visit?.id)}
      onCancel={() => setEditing(null)}
    />
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Visites et rendez-vous de suivi</CardTitle>
        {writes && !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une visite
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {editing === 'new' && form()}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les visites.</p>
        ) : visits?.length ? (
          <ul className="divide-y text-sm">
            {visits.map((visit) =>
              editing === visit.id ? (
                <li key={visit.id} className="py-3">{form(visit)}</li>
              ) : (
                <li key={visit.id} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{formatDay(visit.visit_date)}</span>
                    <span className="text-muted-foreground">{typeLabel(visit.visit_type)}</span>
                    {!hasReport(visit) && (
                      <Badge variant={visit.visit_date > today ? 'secondary' : 'warning'}>
                        {visit.visit_date > today ? 'Prévue' : writes ? 'Compte rendu à écrire' : 'Compte rendu à venir'}
                      </Badge>
                    )}
                    {writes && !editing && (
                      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setEditing(visit.id)}>
                        {hasReport(visit) ? 'Modifier' : 'Compléter'}
                      </Button>
                    )}
                  </div>
                  {hasReport(visit) && <p className="whitespace-pre-wrap text-muted-foreground">{visit.summary}</p>}
                  {visit.next_actions && (
                    <p className="whitespace-pre-wrap">
                      <span className="font-medium">À faire : </span>
                      {visit.next_actions}
                    </p>
                  )}
                  {(visit.apprentice_present || visit.tutor_present) && (
                    <p className="text-xs text-muted-foreground">
                      Présents :{' '}
                      {[visit.apprentice_present && 'apprenti', visit.tutor_present && 'maître d’apprentissage']
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  )}
                </li>
              ),
            )}
          </ul>
        ) : (
          editing !== 'new' && <p className="text-sm text-muted-foreground">Aucune visite enregistrée.</p>
        )}
      </CardContent>
    </Card>
  )
}

interface VisitFormProps {
  visit?: Visit
  isSubmitting: boolean
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

function VisitForm({ visit, isSubmitting, onSubmit, onCancel }: VisitFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="visit_date">Date *</Label>
          <Input id="visit_date" name="visit_date" type="date" required defaultValue={visit?.visit_date} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="visit_type">Type</Label>
          <Select id="visit_type" name="visit_type" defaultValue={visit?.visit_type ?? 'entreprise'}>
            {Object.entries(VISIT_TYPES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
      </div>
      <fieldset className="flex flex-wrap gap-4 text-sm">
        <legend className="mb-2 font-medium">Présents</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="apprentice_present" defaultChecked={visit?.apprentice_present ?? false} />
          Apprenti
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="tutor_present" defaultChecked={visit?.tutor_present ?? false} />
          Maître d’apprentissage
        </label>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="summary">Compte rendu</Label>
        <Textarea id="summary" name="summary" placeholder="À remplir après la visite" defaultValue={visit?.summary ?? ''} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="next_actions">Ce qui est décidé</Label>
        <Textarea id="next_actions" name="next_actions" defaultValue={visit?.next_actions ?? ''} />
      </div>
      <p className="text-xs text-muted-foreground">
        Lisible par l’apprenti et son entreprise : n’y notez rien de confidentiel.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
