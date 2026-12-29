import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatHours } from '@/features/catalogue/lib/program'
import { toIsoDay } from '@/lib/dates'
import { cn } from '@/lib/utils'
import type { Tables } from '@/types/supabase'
import { rateOf, summarize } from '../lib/attendance'

interface AttendanceSummaryCardProps {
  learners: { id: string; name: string }[]
  slots: Tables<'session_slots'>[]
  attendances: Tables<'attendances'>[]
}

export function AttendanceSummaryCard({ learners, slots, attendances }: AttendanceSummaryCardProps) {
  const today = toIsoDay(new Date())
  const rows = learners.map((learner) => ({ ...learner, ...summarize(learner.id, slots, attendances, today) }))
  const total = (key: 'present' | 'absent' | 'missing') => rows.reduce((sum, row) => sum + row[key], 0)
  const rate = rateOf(total('present'), total('absent'))
  const missing = total('missing')

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Assiduité</CardTitle>
        <p className="text-sm text-muted-foreground">
          {rate === null ? 'Aucune présence saisie pour le moment.' : `${rate} % de présence sur la session.`}
          {missing > 0 && ` ${missing} émargement${missing > 1 ? 's' : ''} passé${missing > 1 ? 's' : ''} à compléter.`}
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Bénéficiaire</th>
              <th className="py-2 pr-4 text-right font-medium">Présent</th>
              <th className="py-2 pr-4 text-right font-medium">Absent</th>
              <th className="py-2 pr-4 text-right font-medium">À saisir</th>
              <th className="py-2 pr-4 text-right font-medium">Heures</th>
              <th className="py-2 text-right font-medium">Taux</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="py-2 pr-4 font-medium">{row.name}</td>
                <td className="py-2 pr-4 text-right">{row.present}</td>
                <td className={cn('py-2 pr-4 text-right', row.absent > 0 && 'font-medium text-destructive')}>{row.absent}</td>
                <td className="py-2 pr-4 text-right">{row.missing}</td>
                <td className="whitespace-nowrap py-2 pr-4 text-right">{formatHours(row.hours)}</td>
                <td className="whitespace-nowrap py-2 text-right">{row.rate === null ? '—' : `${row.rate} %`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
