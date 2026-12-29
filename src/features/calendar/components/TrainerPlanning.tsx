import { Link } from 'react-router-dom'
import { useTrainers } from '@/features/trainers/hooks/use-trainers'
import { formatDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { PlanningSession } from '../hooks/use-planning'
import { useUnavailabilities } from '../hooks/use-unavailabilities'
import { isAway } from '../lib/availability'
import { runsOn } from '../lib/planning'

interface TrainerPlanningProps {
  /** Days of the month, YYYY-MM-DD. */
  days: string[]
  today: string
  sessions: PlanningSession[]
}

/** Brings today next to the sticky column of names when the month does not fit. */
function scrollIntoTable(cell: HTMLTableCellElement | null) {
  const names = cell?.parentElement?.firstElementChild as HTMLElement | null | undefined
  const container = cell?.closest('div')
  if (cell && names && container) container.scrollLeft = cell.offsetLeft - names.offsetWidth - 2 * cell.offsetWidth
}

export function TrainerPlanning({ days, today, sessions }: TrainerPlanningProps) {
  const { data: trainers, isError: trainersFailed } = useTrainers()
  const { data: periods, isError: periodsFailed } = useUnavailabilities(days[0], days[days.length - 1])

  if (trainersFailed || periodsFailed) {
    return <p className="py-12 text-center text-destructive">Impossible de charger les disponibilités.</p>
  }
  const rows = trainers?.filter((t) => t.is_active !== false || sessions.some((s) => s.trainer_id === t.id)) ?? []
  if (trainers && rows.length === 0) {
    return <p className="py-12 text-center text-muted-foreground">Aucun formateur.</p>
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-4 text-sm">
        <span className="flex items-center gap-2"><span className="h-4 w-4 rounded bg-primary" />En session</span>
        <span className="flex items-center gap-2">
          <span className="flex h-4 w-4 items-center justify-center rounded bg-apricot-soft text-xs font-semibold text-apricot-ink">×</span>
          Indisponible
        </span>
      </div>
      <div className="relative overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="sticky left-0 z-10 bg-muted px-3 py-2 text-left font-medium">Formateur</th>
              {days.map((day) => (
                <th
                  key={day}
                  ref={day === today ? scrollIntoTable : undefined}
                  aria-current={day === today ? 'date' : undefined}
                  className={cn('min-w-6 py-2 text-center text-xs font-normal text-muted-foreground', day === today && 'font-bold text-primary')}
                >
                  {Number(day.slice(8))}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((trainer) => (
              <tr key={trainer.id} className="border-b last:border-0">
                <th scope="row" className="sticky left-0 z-10 max-w-32 truncate bg-card px-3 py-2 text-left font-medium sm:max-w-44">
                  <Link to={`/dashboard/formateurs/${trainer.id}`} className="hover:underline">
                    {trainer.first_name} {trainer.last_name}
                  </Link>
                </th>
                {days.map((day) => {
                  const busy = sessions.filter((s) => s.trainer_id === trainer.id && runsOn(s, day))
                  const away = isAway(periods ?? [], trainer.id, day)
                  const weekend = [0, 6].includes(new Date(`${day}T12:00:00`).getDay())
                  const label = [away && 'Indisponible', ...busy.map((s) => s.formations?.title ?? 'Session')].filter(Boolean).join(', ')
                  return (
                    <td key={day} className={cn('p-0.5 text-center', weekend && 'bg-muted/40')}>
                      {busy.length > 0 ? (
                        <Link
                          to={`/dashboard/sessions/${busy[0].id}`}
                          title={label}
                          aria-label={`${label}, le ${formatDay(day)}`}
                          className={cn(
                            'flex h-7 items-center justify-center rounded text-xs font-semibold',
                            away || busy.length > 1 ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground',
                          )}
                        >
                          {away || busy.length > 1 ? '!' : ''}
                        </Link>
                      ) : away ? (
                        <span
                          title={label}
                          className="flex h-7 items-center justify-center rounded bg-apricot-soft font-semibold text-apricot-ink"
                        >
                          <span aria-hidden>×</span>
                          <span className="sr-only">Indisponible</span>
                        </span>
                      ) : null}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        Un « ! » signale deux sessions le même jour, ou une session pendant une indisponibilité.
      </p>
    </div>
  )
}
