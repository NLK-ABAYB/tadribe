import { toIsoDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { byMonth, mondayOf, monthLabel, WEEK_KINDS, weekLabel, type WeekKind } from './calendar'

const KIND_STYLES: Record<WeekKind, string> = {
  centre: 'border-primary bg-primary text-primary-foreground',
  entreprise: 'border-apricot/60 bg-apricot-soft text-apricot-ink',
  mixte: 'border-primary bg-secondary text-foreground',
  conges: 'border-border bg-muted text-muted-foreground',
}

interface WeekGridProps {
  weeks: string[]
  calendar: Record<string, WeekKind>
  /** Sans cette fonction, le calendrier est en lecture seule. */
  onToggle?: (week: string) => void
}

export function WeekGrid({ weeks, calendar, onToggle }: WeekGridProps) {
  const current = mondayOf(toIsoDay(new Date()))
  return (
    <div className="space-y-3">
      {byMonth(weeks).map(({ month, weeks: list }) => (
        <div key={month} className="gap-3 sm:flex sm:items-center">
          <p className="mb-1 w-32 shrink-0 text-sm font-medium first-letter:uppercase sm:mb-0">{monthLabel(month)}</p>
          <div className="flex flex-wrap gap-1.5">
            {list.map((week) => {
              const kind = calendar[week]
              const className = cn(
                'w-[5.5rem] rounded-md border px-1 py-1 text-center text-xs leading-tight',
                kind ? KIND_STYLES[kind] : 'border-dashed text-muted-foreground',
                week === current && 'ring-2 ring-ring ring-offset-2',
              )
              const content = (
                <>
                  <span className="block tabular-nums">{weekLabel(week)}</span>
                  <span className="block font-medium">{kind ? WEEK_KINDS[kind] : 'À définir'}</span>
                </>
              )
              return onToggle ? (
                <button
                  key={week}
                  type="button"
                  onClick={() => onToggle(week)}
                  className={cn(className, 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2')}
                >
                  {content}
                </button>
              ) : (
                <div key={week} className={className}>{content}</div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
