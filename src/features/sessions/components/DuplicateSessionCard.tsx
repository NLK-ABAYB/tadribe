import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { addDays, daysBetween, formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useDuplicateSession } from '../hooks/use-sessions'

interface DuplicateSessionCardProps {
  session: Tables<'sessions'>
  slots: Tables<'session_slots'>[]
  onClose: () => void
}

export function DuplicateSessionCard({ session, slots, onClose }: DuplicateSessionCardProps) {
  const navigate = useNavigate()
  const duplicate = useDuplicateSession()
  const [startDate, setStartDate] = useState('')
  const shift = startDate ? daysBetween(session.start_date, startDate) : 0

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    try {
      const { id, slotsCopied } = await duplicate.mutateAsync({ session, slots, shift })
      if (slotsCopied) toast.success('Session dupliquée')
      else toast.warning('Session dupliquée sans ses créneaux. Recréez-les depuis l’émargement.')
      onClose()
      navigate(`/dashboard/sessions/${id}`)
    } catch {
      toast.error('La session n’a pas été dupliquée')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Dupliquer la session</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Le formateur, le lieu, les places et les créneaux sont repris. Les inscriptions ne le sont pas.
          </p>
          <div className="max-w-xs space-y-2">
            <Label htmlFor="duplicate-start">Nouvelle date de début</Label>
            <Input id="duplicate-start" type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          {startDate && (
            <p className="text-sm">
              Du {formatDay(startDate)} au {formatDay(addDays(session.end_date, shift))}
              {slots.length > 0 && `, avec ${slots.length} créneau${slots.length > 1 ? 'x' : ''}`}.
              {shift % 7 !== 0 && slots.length > 0 && ' Le jour de la semaine change : vérifiez que les créneaux évitent le week-end.'}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={duplicate.isPending || !startDate}>
              {duplicate.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Dupliquer
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onClose}>Annuler</Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
