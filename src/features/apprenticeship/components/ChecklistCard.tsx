import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { useUpdateEnrollment } from '@/features/enrollments/hooks/use-enrollments'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Json } from '@/types/supabase'
import { checklistItems, readChecklist } from '../lib/apprenticeship'

interface ChecklistCardProps {
  enrollmentId: string
  checklist: Json
  birthDate: string | null
  startDate: string | null
}

export function ChecklistCard({ enrollmentId, checklist, birthDate, startDate }: ChecklistCardProps) {
  const { role } = useAuthContext()
  const updateEnrollment = useUpdateEnrollment()
  const done = readChecklist(checklist)

  async function toggle(key: string) {
    const next = { ...done }
    if (next[key]) delete next[key]
    else next[key] = toIsoDay(new Date())
    try {
      await updateEnrollment.mutateAsync({ id: enrollmentId, apprentice_checklist: next })
    } catch {
      toast.error('La modification n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Informations données à l’arrivée (Ind. 15)</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {checklistItems(birthDate, startDate).map(({ key, label }) => (
            <li key={key} className="flex items-center justify-between gap-4 py-2">
              <span>
                {label}
                {done[key] && <span className="block text-xs text-muted-foreground">Le {formatDay(done[key])}</span>}
              </span>
              <Button
                size="sm"
                variant={done[key] ? 'default' : 'outline'}
                aria-pressed={!!done[key]}
                aria-label={`${label} : ${done[key] ? 'fait' : 'à faire'}`}
                disabled={!role.isStaff || updateEnrollment.isPending}
                onClick={() => toggle(key)}
              >
                {done[key] ? 'Fait' : 'À faire'}
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
