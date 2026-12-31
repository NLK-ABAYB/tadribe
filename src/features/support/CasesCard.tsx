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
import { useEnrollments } from '@/features/enrollments/hooks/use-enrollments'
import { formatDay, toIsoDay } from '@/lib/dates'
import { caseProblem } from './case-problem'
import { CASE_OUTCOMES, CASE_REASONS, useSaveSupportCase, useSupportCases, type SupportCase } from './use-support'

const label = (labels: Record<string, string>, key: string | null) => (key ? labels[key] : '')

export function CasesCard() {
  const { profile } = useAuthContext()
  const { data: cases, isLoading, isError } = useSupportCases(true)
  const saveCase = useSaveSupportCase()
  const [editing, setEditing] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    const row = {
      enrollment_id: String(values.get('enrollment_id')),
      reported_on: String(values.get('reported_on')),
      reason: String(values.get('reason')),
      description: text('description') ?? '',
      handled_on: text('handled_on'),
      handling: text('handling'),
      closed_on: text('closed_on'),
      outcome: text('outcome'),
    }
    const problem = caseProblem(row)
    if (problem) {
      toast.error(problem)
      return
    }
    try {
      await saveCase.mutateAsync({ ...(id && { id }), organization_id: profile.organization_id, ...row })
      toast.success('Signalement enregistré')
      setEditing(null)
    } catch {
      toast.error('Le signalement n’a pas été enregistré')
    }
  }

  const form = (supportCase?: SupportCase) => (
    <CaseForm
      supportCase={supportCase}
      isSubmitting={saveCase.isPending}
      onSubmit={(event) => handleSubmit(event, supportCase?.id)}
      onCancel={() => setEditing(null)}
    />
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">Signalements et ruptures (Ind. 14)</CardTitle>
        {!editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Visible seulement par l’administrateur et le gestionnaire. En cas de danger immédiat, appelez d’abord les secours.
        </p>
        {editing === 'new' && form()}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les signalements.</p>
        ) : cases?.length ? (
          <ul className="divide-y text-sm">
            {cases.map((c) => {
              if (editing === c.id) return <li key={c.id} className="py-3">{form(c)}</li>
              const person = c.enrollments.beneficiaries
              return (
                <li key={c.id} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{person?.first_name} {person?.last_name}</span>
                    <span className="text-muted-foreground">{formatDay(c.reported_on)}</span>
                    <Badge variant={c.closed_on ? 'secondary' : c.handled_on ? 'success' : 'destructive'}>
                      {c.closed_on ? label(CASE_OUTCOMES, c.outcome) : c.handled_on ? 'En cours de traitement' : 'À traiter'}
                    </Badge>
                    {!editing && (
                      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setEditing(c.id)}>
                        Modifier
                      </Button>
                    )}
                  </div>
                  <p>{label(CASE_REASONS, c.reason)}</p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{c.description}</p>
                  {c.handling && (
                    <p className="whitespace-pre-wrap">
                      <span className="font-medium">Fait le {formatDay(c.handled_on)} : </span>
                      {c.handling}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          editing !== 'new' && <p className="text-sm text-muted-foreground">Aucun signalement.</p>
        )}
      </CardContent>
    </Card>
  )
}

interface CaseFormProps {
  supportCase?: SupportCase
  isSubmitting: boolean
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

function CaseForm({ supportCase, isSubmitting, onSubmit, onCancel }: CaseFormProps) {
  const { data: enrollments } = useEnrollments()
  const options = (enrollments ?? [])
    .filter((e) => e.id === supportCase?.enrollment_id || (e.status !== 'annule' && e.status !== 'pre_inscrit'))
    .map((e) => ({
      id: e.id,
      label: `${e.beneficiaries?.last_name ?? ''} ${e.beneficiaries?.first_name ?? ''}, ${e.sessions?.formations?.title ?? 'formation'}`,
    }))
    .sort((a, b) => a.label.localeCompare(b.label, 'fr'))

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="case-enrollment">Personne concernée *</Label>
          <Select key={options.length} id="case-enrollment" name="enrollment_id" required defaultValue={supportCase?.enrollment_id ?? ''}>
            <option value="" disabled>Choisir</option>
            {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="case-reason">Situation *</Label>
          <Select id="case-reason" name="reason" defaultValue={supportCase?.reason ?? 'difficultes'}>
            {Object.entries(CASE_REASONS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="case-date">Signalé le *</Label>
          <Input id="case-date" name="reported_on" type="date" required defaultValue={supportCase?.reported_on ?? toIsoDay(new Date())} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="case-description">Ce qui se passe *</Label>
          <Textarea id="case-description" name="description" required defaultValue={supportCase?.description} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="case-handling">Ce qui a été fait</Label>
          <Textarea
            id="case-handling"
            name="handling"
            placeholder="Entretien, contact avec l’entreprise, médiateur, inspection du travail"
            defaultValue={supportCase?.handling ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="case-handled">Première action le</Label>
          <Input id="case-handled" name="handled_on" type="date" defaultValue={supportCase?.handled_on ?? ''} />
        </div>
        <div />
        <div className="space-y-2">
          <Label htmlFor="case-outcome">Issue</Label>
          <Select id="case-outcome" name="outcome" defaultValue={supportCase?.outcome ?? ''}>
            <option value="">Pas encore connue</option>
            {Object.entries(CASE_OUTCOMES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="case-closed">Clos le</Label>
          <Input id="case-closed" name="closed_on" type="date" defaultValue={supportCase?.closed_on ?? ''} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
