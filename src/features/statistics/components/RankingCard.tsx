import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Ranked } from '../lib/statistics'

interface RankingCardProps {
  title: string
  rows: Ranked[]
  format: (value: number) => string
  /** Value of a full bar. Defaults to the highest row. */
  max?: number
  empty: string
}

const SHOWN = 6

export function RankingCard({ title, rows, format, max, empty }: RankingCardProps) {
  const [expanded, setExpanded] = useState(false)
  const full = max ?? Math.max(...rows.map((r) => r.value), 1)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{empty}</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {(expanded ? rows : rows.slice(0, SHOWN)).map(({ label, value, detail }) => (
              <li key={label} className="space-y-1">
                <div className="flex justify-between gap-4">
                  <span className="min-w-0 break-words">
                    {label}
                    {detail && <span className="text-muted-foreground"> ({detail})</span>}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">{format(value)}</span>
                </div>
                <div className="h-2 rounded-r bg-muted">
                  <div className="h-full rounded-r bg-primary" style={{ width: `${Math.max(0, value / full) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {rows.length > SHOWN && (
          <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Réduire' : `Voir les ${rows.length}`}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
