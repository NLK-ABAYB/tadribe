import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { FUNDING_TYPES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useAbsenceReminders, useAbsences, useRecordAbsenceReminder, useUpdateAbsences } from '../hooks/use-absences'
import { absenceDays, absenceEmail, followUps, type AbsenceFollowUp } from '../lib/absences'

type AbsenceRow = NonNullable<ReturnType<typeof useAbsences>['data']>[number]

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count > 1 ? many : one}`

export function AbsencesPage() {
  const { data: absences, isError: absencesFailed } = useAbsences()
  const { data: reminders, isError: remindersFailed } = useAbsenceReminders()

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Absences' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Absences</h1>
        <p className="text-muted-foreground">Relancez les absents et prévenez les financeurs (Ind. 12)</p>
      </div>
      {absencesFailed || remindersFailed ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les absences.</p>
      ) : !absences || !reminders ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <OpenAbsences groups={followUps(absences, reminders, toIsoDay(new Date()))} />
          <FunderReports absences={absences} />
        </>
      )}
    </div>
  )
}

function OpenAbsences({ groups }: { groups: AbsenceFollowUp<AbsenceRow>[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">À suivre</CardTitle>
        <p className="text-sm text-muted-foreground">
          Trois relances sont prévues : 1, 3 et 7 jours après la première absence. Une absence sort de la liste quand vous
          la clôturez.
        </p>
      </CardHeader>
      <CardContent>
        {groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune absence à suivre.</p>
        ) : (
          <ul className="divide-y">
            {groups.map((group) => <FollowUpRow key={group.enrollmentId} group={group} />)}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function FollowUpRow({ group }: { group: AbsenceFollowUp<AbsenceRow> }) {
  const { profile, organization } = useAuthContext()
  const recordReminder = useRecordAbsenceReminder()
  const updateAbsences = useUpdateAbsences()
  const [closing, setClosing] = useState(false)
  const { beneficiaries: learner, sessions: session } = group.absences[0].enrollments
  const days = absenceDays(group.absences)
  const email = absenceEmail({
    firstName: learner.first_name,
    formation: session.formations.title,
    days,
    organization: organization?.name ?? '',
  })

  async function handleReminder(channel: 'email' | 'telephone') {
    if (!profile?.organization_id) return
    try {
      await recordReminder.mutateAsync({
        organization_id: profile.organization_id,
        enrollment_id: group.enrollmentId,
        sent_on: toIsoDay(new Date()),
        channel,
        sent_by: profile.id,
      })
      toast.success('Relance enregistrée')
    } catch {
      toast.error('La relance n’a pas été enregistrée')
    }
  }

  async function handleClose(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    try {
      await updateAbsences.mutateAsync({
        ids: group.absences.map((a) => a.id),
        updates: {
          absence_justified: values.get('justified') === 'oui',
          absence_reason: String(values.get('reason')).trim() || 'Sans précision',
        },
      })
      toast.success('Absence clôturée')
    } catch {
      toast.error('L’absence n’a pas été clôturée')
    }
  }

  return (
    <li className="space-y-3 py-4 text-sm first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link to={`/dashboard/inscriptions/${group.enrollmentId}`} className="font-medium text-primary hover:underline">
            {learner.first_name} {learner.last_name}
          </Link>
          <p>{session.formations.title}</p>
          <p className="text-muted-foreground">
            {plural(group.absences.length, 'créneau manqué', 'créneaux manqués')} : {days.map(formatDay).join(', ')}
            {learner.phone && `. Tél. ${learner.phone}`}
          </p>
        </div>
        <Badge variant={group.isDue ? 'warning' : 'outline'}>
          {group.nextOn === null
            ? '3 relances faites'
            : `Relance ${group.remindersDone + 1} ${group.isDue ? 'à faire' : `le ${formatDay(group.nextOn)}`}`}
        </Badge>
      </div>
      {closing ? (
        <form onSubmit={handleClose} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[auto_1fr_auto] sm:items-end">
          <div className="space-y-2">
            <Label htmlFor={`justified-${group.enrollmentId}`}>Justificatif reçu</Label>
            <Select id={`justified-${group.enrollmentId}`} name="justified">
              <option value="oui">Oui</option>
              <option value="non">Non</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`reason-${group.enrollmentId}`}>Motif (sans détail médical)</Label>
            <Input id={`reason-${group.enrollmentId}`} name="reason" maxLength={200} />
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={updateAbsences.isPending}>Clôturer</Button>
            <Button type="button" variant="outline" onClick={() => setClosing(false)}>Annuler</Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {learner.email && (
            <a
              href={`mailto:${encodeURIComponent(learner.email)}?subject=${encodeURIComponent(email.subject)}&body=${encodeURIComponent(email.body)}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <Mail className="mr-2 h-4 w-4" />
              Écrire un email
            </a>
          )}
          {group.nextOn !== null && (
            <>
              {learner.email && (
                <Button size="sm" variant="outline" disabled={recordReminder.isPending} onClick={() => handleReminder('email')}>
                  Email envoyé
                </Button>
              )}
              <Button size="sm" variant="outline" disabled={recordReminder.isPending} onClick={() => handleReminder('telephone')}>
                Appel passé
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" onClick={() => setClosing(true)}>Clôturer</Button>
        </div>
      )}
    </li>
  )
}

function FunderReports({ absences }: { absences: AbsenceRow[] }) {
  const updateAbsences = useUpdateAbsences()
  const groups = new Map<string, AbsenceRow[]>()
  for (const absence of absences) {
    if (absence.signaled_to_funder || !activeDossiers(absence).length) continue
    groups.set(absence.enrollment_id, [...(groups.get(absence.enrollment_id) ?? []), absence])
  }

  async function handleReported(rows: AbsenceRow[]) {
    try {
      await updateAbsences.mutateAsync({ ids: rows.map((r) => r.id), updates: { signaled_to_funder: true } })
      toast.success('Signalement enregistré')
    } catch {
      toast.error('Le signalement n’a pas été enregistré')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">À signaler au financeur</CardTitle>
        <p className="text-sm text-muted-foreground">
          Absences sur des formations financées, justifiées ou non. Prévenez le financeur sur son portail, puis notez-le ici.
        </p>
      </CardHeader>
      <CardContent>
        {groups.size === 0 ? (
          <p className="text-sm text-muted-foreground">Rien à signaler.</p>
        ) : (
          <ul className="divide-y text-sm">
            {[...groups].map(([enrollmentId, rows]) => {
              const { beneficiaries: learner, sessions: session } = rows[0].enrollments
              return (
                <li key={enrollmentId} className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1 basis-64">
                    <p className="font-medium">{learner.first_name} {learner.last_name}</p>
                    <p>
                      {activeDossiers(rows[0]).map((dossier, index) => (
                        <span key={dossier.id}>
                          {index > 0 && ', '}
                          <Link to={`/dashboard/financements/${dossier.id}`} className="text-primary hover:underline">
                            {dossier.funder_name || FUNDING_TYPES[dossier.funding_type]}
                          </Link>
                        </span>
                      ))}
                    </p>
                    <p className="text-muted-foreground">
                      {session.formations.title} : {absenceDays(rows).map(formatDay).join(', ')}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" disabled={updateAbsences.isPending} onClick={() => handleReported(rows)}>
                    Financeur prévenu
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

const activeDossiers = (absence: AbsenceRow) =>
  absence.enrollments.funding_dossiers.filter((d) => d.status !== 'refuse' && d.status !== 'annule')
