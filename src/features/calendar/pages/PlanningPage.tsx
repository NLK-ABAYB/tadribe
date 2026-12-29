import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/select'
import { toIsoDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { useAuthContext } from '@/features/auth/auth-context'
import { TrainerPlanning } from '../components/TrainerPlanning'
import { usePlanning, type PlanningSession } from '../hooks/use-planning'
import { hoursOn, monthWeeks, runsOn } from '../lib/planning'

const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

export function PlanningPage() {
  const { role } = useAuthContext()
  const [byTrainer, setByTrainer] = useState(false)
  const [month, setMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [trainerId, setTrainerId] = useState('')
  const weeks = monthWeeks(month.getFullYear(), month.getMonth())
  const days = weeks.flat()
  const { data, isLoading, isError } = usePlanning(days[0], days[days.length - 1])

  const today = toIsoDay(new Date())
  const monthPrefix = toIsoDay(month).slice(0, 7)
  const trainers = new Map(
    data?.flatMap((s) => (s.trainer_id && s.trainers ? [[s.trainer_id, `${s.trainers.first_name} ${s.trainers.last_name}`]] : [])),
  )
  const activeTrainer = trainers.has(trainerId) ? trainerId : ''
  const sessions = data?.filter((s) => !activeTrainer || s.trainer_id === activeTrainer) ?? []
  const on = (day: string) => sessions.filter((s) => runsOn(s, day))
  const busyDays = days.filter((day) => day.startsWith(monthPrefix) && on(day).length > 0)

  function move(offset: number) {
    setMonth((m) => new Date(m.getFullYear(), m.getMonth() + offset, 1))
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Planning' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-3xl font-semibold tracking-tight first-letter:uppercase">
          {month.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          {role.isStaff && (
            <div role="group" aria-label="Affichage" className="flex w-full rounded-md border bg-card p-1 sm:w-auto">
              {[false, true].map((value) => (
                <Button
                  key={String(value)}
                  size="sm"
                  variant={byTrainer === value ? 'default' : 'ghost'}
                  aria-pressed={byTrainer === value}
                  className="h-8 flex-1"
                  onClick={() => setByTrainer(value)}
                >
                  {value ? 'Formateurs' : 'Sessions'}
                </Button>
              ))}
            </div>
          )}
          {!byTrainer && (
            <Select
              aria-label="Filtrer par formateur"
              className="w-full sm:w-auto"
              value={activeTrainer}
              onChange={(e) => setTrainerId(e.target.value)}
            >
              <option value="">Tous les formateurs</option>
              {[...trainers].map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </Select>
          )}
          <Button variant="outline" size="icon" aria-label="Mois précédent" onClick={() => move(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
          >
            Aujourd’hui
          </Button>
          <Button variant="outline" size="icon" aria-label="Mois suivant" onClick={() => move(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger le planning.</p>
      ) : byTrainer ? (
        <TrainerPlanning days={days.filter((day) => day.startsWith(monthPrefix))} today={today} sessions={data ?? []} />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
            <div className="grid grid-cols-7 border-b bg-muted/50 text-sm font-medium">
              {WEEKDAYS.map((day) => (
                <div key={day} className="px-3 py-2">{day}</div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day, i) => (
                <div
                  key={day}
                  className={cn(
                    'min-h-28 min-w-0 space-y-1 p-2',
                    i % 7 !== 6 && 'border-r',
                    i < days.length - 7 && 'border-b',
                    !day.startsWith(monthPrefix) && 'bg-muted/30',
                  )}
                >
                  <span
                    aria-current={day === today ? 'date' : undefined}
                    className={cn(
                      'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs',
                      day === today ? 'bg-primary font-semibold text-primary-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {Number(day.slice(8))}
                  </span>
                  {on(day).map((session) => (
                    <SessionChip key={session.id} session={session} day={day} />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 md:hidden">
            {busyDays.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Aucune session ce mois-ci</p>
            ) : (
              busyDays.map((day) => (
                <section key={day} className="space-y-2">
                  <h2 className="text-sm font-semibold first-letter:uppercase">
                    {new Date(`${day}T12:00:00`).toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'long',
                    })}
                  </h2>
                  {on(day).map((session) => (
                    <SessionChip key={session.id} session={session} day={day} />
                  ))}
                </section>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}

function SessionChip({ session, day }: { session: PlanningSession; day: string }) {
  const title = session.formations?.title ?? session.code ?? 'Session'
  const place = session.is_remote ? 'Distanciel' : session.locations?.name
  const details = [hoursOn(session, day), place, session.trainers && `${session.trainers.first_name} ${session.trainers.last_name}`]
    .filter(Boolean)
    .join(', ')

  return (
    <Link
      to={`/dashboard/sessions/${session.id}`}
      title={[title, details].filter(Boolean).join('\n')}
      className={cn(
        'block rounded-md px-2 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        session.status === 'planifiee'
          ? 'border border-dashed border-primary/40 bg-card hover:bg-accent'
          : 'border border-transparent bg-accent text-accent-foreground hover:bg-accent/70',
      )}
    >
      <span className="block truncate font-medium">{title}</span>
      {details && <span className="block truncate opacity-80">{details}</span>}
    </Link>
  )
}
