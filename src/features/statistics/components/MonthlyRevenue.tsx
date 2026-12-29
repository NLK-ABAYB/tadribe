import { useState } from 'react'
import { cn } from '@/lib/utils'
import { formatEuros } from '@/features/invoicing/lib/calculations'

const MONTHS = Array.from({ length: 12 }, (_, month) => {
  const date = new Date(2026, month, 1)
  return {
    short: date.toLocaleDateString('fr-FR', { month: 'narrow' }),
    long: date.toLocaleDateString('fr-FR', { month: 'long' }),
  }
})

/** Rounds the axis up to 1, 2 or 5 times a power of ten. */
function niceCeiling(value: number): number {
  if (value <= 0) return 0
  const power = 10 ** Math.floor(Math.log10(value))
  return [1, 2, 5, 10].map((step) => step * power).find((step) => step >= value) ?? value
}

const axisLabel = (value: number) => `${value.toLocaleString('fr-FR')} €`

export function MonthlyRevenue({ values }: { values: number[] }) {
  const [active, setActive] = useState<number | null>(null)
  const top = niceCeiling(Math.max(...values, 0))
  const bottom = niceCeiling(Math.max(...values.map((v) => -v), 0))
  const range = top + bottom || 1
  const percent = (value: number) => `${(value / range) * 100}%`

  return (
    <figure className="space-y-3">
      <div className="flex gap-3">
        <div className="relative h-52 w-16 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
          {[...new Set([top, 0, -bottom || 0])].filter((tick) => tick === 0 || Math.abs(tick) / range > 0.1).map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: percent(top - tick) }}>
              {axisLabel(tick)}
            </span>
          ))}
        </div>
        <div className="relative h-52 min-w-0 flex-1">
          {[top, top / 2, 0, -bottom].map((tick, i) => (
            <span
              key={i}
              className={cn('absolute inset-x-0 border-t', i === 2 && 'border-input')}
              style={{ top: percent(top - tick) }}
            />
          ))}
          <div className="absolute inset-0 flex">
            {values.map((value, month) => (
              <div
                key={month}
                tabIndex={0}
                role="img"
                aria-label={`${MONTHS[month].long} : ${formatEuros(value)}`}
                className="group relative flex-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onMouseEnter={() => setActive(month)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(month)}
                onBlur={() => setActive(null)}
              >
                <span
                  className={cn(
                    'absolute left-1/2 w-3/5 max-w-6 -translate-x-1/2 bg-primary transition-opacity',
                    value >= 0 ? 'rounded-t' : 'rounded-b',
                    active !== null && active !== month && 'opacity-50',
                  )}
                  style={{ top: percent(top - Math.max(value, 0)), height: percent(Math.abs(value)) }}
                />
                {active === month && (
                  <span
                    className={cn(
                      'pointer-events-none absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs shadow-md',
                      month < 3 ? 'left-0' : month > 8 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                    )}
                  >
                    <strong className="block text-sm font-semibold">{formatEuros(value)}</strong>
                    {MONTHS[month].long}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden className="ml-[4.75rem] flex text-xs text-muted-foreground">
        {MONTHS.map(({ short }, month) => <span key={month} className="flex-1 text-center uppercase">{short}</span>)}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Voir les montants</summary>
        <table className="mt-2 w-full max-w-sm">
          <tbody>
            {values.map((value, month) => (
              <tr key={month} className="border-b last:border-0">
                <th scope="row" className="py-1.5 text-left font-normal capitalize">{MONTHS[month].long}</th>
                <td className="py-1.5 text-right tabular-nums">{formatEuros(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
