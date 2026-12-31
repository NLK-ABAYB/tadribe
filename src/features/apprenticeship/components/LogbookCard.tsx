import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay } from '@/lib/dates'
import { useCommentPeriod, usePeriods, useSavePeriod, type Period } from '../hooks/use-apprenticeship'

const PARTIES = [
  { side: 'apprentice', label: 'Avis de l’apprenti', comment: 'apprentice_comment', at: 'apprentice_comment_at' },
  { side: 'tutor', label: 'Avis de l’entreprise', comment: 'tutor_comment', at: 'tutor_comment_at' },
] as const

/** Livret partagé : le centre décrit chaque période, l'apprenti et l'entreprise donnent leur avis. */
export function LogbookCard({ enrollmentId, title = 'Livret d’apprentissage (Ind. 13)' }: { enrollmentId: string; title?: string }) {
  const { profile, role } = useAuthContext()
  const { data: periods, isLoading, isError } = usePeriods(enrollmentId)
  const savePeriod = useSavePeriod()
  const [editing, setEditing] = useState<string | null>(null)

  const writes = role.isStaff || role.role === 'formateur'
  const mySide =
    role.role === 'entreprise' ? 'tutor' : role.role === 'apprenti' || role.role === 'apprenant' ? 'apprentice' : null

  async function handleSubmit(values: PeriodValues, id?: string) {
    if (!profile?.organization_id) return
    try {
      await savePeriod.mutateAsync({ ...values, id, organization_id: profile.organization_id, enrollment_id: enrollmentId })
      toast.success('Période enregistrée')
      setEditing(null)
    } catch {
      toast.error('La période n’a pas été enregistrée')
    }
  }

  const form = (period?: Period) => (
    <PeriodForm
      period={period}
      isSubmitting={savePeriod.isPending}
      onSubmit={(values) => handleSubmit(values, period?.id)}
      onCancel={() => setEditing(null)}
    />
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">{title}</CardTitle>
        {writes && !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une période
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {editing === 'new' && form()}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger le livret.</p>
        ) : periods?.length ? (
          periods.map((period) =>
            editing === period.id ? (
              <div key={period.id}>{form(period)}</div>
            ) : (
              <article key={period.id} className="space-y-3 border-t pt-4 text-sm first:border-0 first:pt-0">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-semibold">
                    Du {formatDay(period.period_start)} au {formatDay(period.period_end)}
                  </h3>
                  {writes && !editing && (
                    <Button size="sm" variant="ghost" onClick={() => setEditing(period.id)}>
                      Modifier
                    </Button>
                  )}
                </div>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Text label="Appris au centre" value={period.centre_work} />
                  <Text label="Missions en entreprise" value={period.company_work} />
                  {period.next_goals && <Text label="Objectifs pour la suite" value={period.next_goals} />}
                </dl>
                <div className="grid gap-4 rounded-lg bg-accent/40 p-4 sm:grid-cols-2">
                  {PARTIES.map(({ side, label, comment, at }) =>
                    mySide === side ? (
                      <CommentForm key={side} periodId={period.id} label={label} value={period[comment]} at={period[at]} />
                    ) : (
                      <div key={side}>
                        <p className="font-medium">{label}</p>
                        <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{period[comment] ?? 'Pas encore donné'}</p>
                        {period[at] && <p className="mt-1 text-xs text-muted-foreground">Le {formatDay(period[at])}</p>}
                      </div>
                    ),
                  )}
                </div>
              </article>
            ),
          )
        ) : (
          editing !== 'new' && (
            <p className="text-sm text-muted-foreground">
              {writes
                ? 'Décrivez chaque période : ce qui est appris au centre et les missions confiées en entreprise. L’apprenti et l’entreprise donnent leur avis depuis leur espace.'
                : 'Le centre de formation n’a pas encore rempli le livret.'}
            </p>
          )
        )}
      </CardContent>
    </Card>
  )
}

function Text({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-medium">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-muted-foreground">{value}</dd>
    </div>
  )
}

function CommentForm({ periodId, label, value, at }: { periodId: string; label: string; value: string | null; at: string | null }) {
  const commentPeriod = useCommentPeriod()
  const [text, setText] = useState(value ?? '')

  async function handleSave() {
    try {
      await commentPeriod.mutateAsync({ id: periodId, comment: text })
      toast.success('Votre avis est enregistré')
    } catch {
      toast.error('Votre avis n’a pas été enregistré')
    }
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`comment-${periodId}`}>{label}</Label>
      <Textarea
        id={`comment-${periodId}`}
        maxLength={5000}
        placeholder="Ce qui s’est bien passé, les difficultés, ce qu’il faudrait prévoir."
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={handleSave} disabled={commentPeriod.isPending || !text.trim() || text.trim() === value}>
          Enregistrer
        </Button>
        {at && <span className="text-xs text-muted-foreground">Donné le {formatDay(at)}</span>}
      </div>
    </div>
  )
}

type PeriodValues = Pick<Period, 'period_start' | 'period_end' | 'centre_work' | 'company_work' | 'next_goals'>

interface PeriodFormProps {
  period?: Period
  isSubmitting: boolean
  onSubmit: (values: PeriodValues) => void
  onCancel: () => void
}

function PeriodForm({ period, isSubmitting, onSubmit, onCancel }: PeriodFormProps) {
  const [start, setStart] = useState(period?.period_start ?? '')

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim()
    if (!text('centre_work') || !text('company_work')) {
      toast.error('Décrivez le travail au centre et en entreprise')
      return
    }
    onSubmit({
      period_start: text('period_start'),
      period_end: text('period_end'),
      centre_work: text('centre_work'),
      company_work: text('company_work'),
      next_goals: text('next_goals') || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="period_start">Du *</Label>
          <Input id="period_start" name="period_start" type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="period_end">Au *</Label>
          <Input id="period_end" name="period_end" type="date" required min={start} defaultValue={period?.period_end} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="centre_work">Appris au centre *</Label>
          <Textarea id="centre_work" name="centre_work" required defaultValue={period?.centre_work} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="company_work">Missions en entreprise *</Label>
          <Textarea id="company_work" name="company_work" required defaultValue={period?.company_work} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="next_goals">Objectifs pour la suite</Label>
          <Textarea id="next_goals" name="next_goals" defaultValue={period?.next_goals ?? ''} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Lisible par l’apprenti et son entreprise.</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
