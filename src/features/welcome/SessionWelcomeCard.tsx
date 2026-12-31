import { Link } from 'react-router-dom'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useEnrollments } from '@/features/enrollments/hooks/use-enrollments'
import { holdsSeat } from '@/features/sessions/lib/seats'
import { formatDay } from '@/lib/dates'
import { reportSending } from './send-toast'
import { useSendWelcome, useWelcomes } from './use-welcome'

/** Dossiers d'inscription de toute la session : qui a reçu quoi, et envoi groupé. */
export function SessionWelcomeCard({ sessionId }: { sessionId: string }) {
  const { data: enrollments } = useEnrollments(sessionId)
  const active = enrollments?.filter(holdsSeat) ?? []
  const { data: welcomes } = useWelcomes(active.map((e) => e.id))
  const send = useSendWelcome()
  if (!active.length) return null

  const ready = active.filter(
    (e) => !e.convocation_sent && e.beneficiaries?.email && (e.status === 'confirme' || e.status === 'en_formation'),
  )

  async function handleSend(ids: string[]) {
    try {
      reportSending(await send.mutateAsync(ids))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’envoi a échoué')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-4 space-y-0 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <CardTitle className="text-base">Convocations et documents d’accueil</CardTitle>
          <p className="text-sm text-muted-foreground">
            Chaque personne reçoit un lien vers sa convocation, le livret d’accueil et le règlement intérieur.
          </p>
        </div>
        {ready.length > 0 && (
          <Button size="sm" onClick={() => handleSend(ready.map((e) => e.id))} disabled={send.isPending}>
            {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Envoyer à {ready.length} inscrit{ready.length > 1 ? 's' : ''}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {active.map((enrollment) => {
            const person = enrollment.beneficiaries
            const welcome = welcomes?.find((w) => w.enrollment_id === enrollment.id)
            const state = [
              enrollment.convocation_sent
                ? `Convocation envoyée${enrollment.convocation_date ? ` le ${formatDay(enrollment.convocation_date)}` : ''}`
                : !person?.email
                  ? 'Adresse email à compléter'
                  : enrollment.status === 'confirme' || enrollment.status === 'en_formation'
                    ? 'Convocation à envoyer'
                    : 'Inscription à confirmer',
              enrollment.rules_acknowledged ? 'règlement accepté' : welcome?.viewed_at ? 'dossier ouvert' : null,
            ]
            return (
              <li key={enrollment.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0 text-sm">
                  <Link to={`/dashboard/inscriptions/${enrollment.id}`} className="font-medium text-primary hover:underline">
                    {person?.first_name} {person?.last_name}
                  </Link>
                  <p className="text-muted-foreground">{state.filter(Boolean).join(', ')}</p>
                </div>
                {person?.email && enrollment.convocation_sent && !enrollment.rules_acknowledged && (
                  <Button size="sm" variant="outline" onClick={() => handleSend([enrollment.id])} disabled={send.isPending}>
                    Renvoyer
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}
