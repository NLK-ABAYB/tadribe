import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { reportSending } from '@/features/welcome/send-toast'
import { formatDay } from '@/lib/dates'
import { useSendSurvey, useSurveyRecipients, type SurveyRecipient } from '../hooks/use-survey-sending'

function stateOf(recipient: SurveyRecipient): string {
  if (!recipient.email) return 'Adresse email à compléter'
  const state = recipient.reminded_at
    ? `relance envoyée le ${formatDay(recipient.reminded_at)}`
    : recipient.sent_at
      ? `envoyé le ${formatDay(recipient.sent_at)}`
      : 'à envoyer'
  return [recipient.email, state].join(', ')
}

/** Who received the link. Never who answered: trainees are promised that nobody knows. */
export function SurveyRecipientsCard({ evaluationId, responses }: { evaluationId: string; responses: number }) {
  const { data: recipients, isError } = useSurveyRecipients(evaluationId)
  const send = useSendSurvey(evaluationId)
  const waiting = recipients?.filter((r) => r.email && !r.sent_at) ?? []
  const invited = recipients?.filter((r) => r.sent_at) ?? []
  const toRemind = responses < invited.length ? invited.filter((r) => r.email && !r.reminded_at) : []
  const reminder = waiting.length === 0
  const targets = reminder ? toRemind : waiting

  async function handleSend(ids: string[], isReminder: boolean) {
    try {
      const result = await send.mutateAsync({ ids, reminder: isReminder })
      reportSending(result, isReminder ? 'Relance envoyée' : 'Questionnaire envoyé', isReminder ? 'relances envoyées' : 'questionnaires envoyés')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’envoi a échoué')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-4 space-y-0 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <CardTitle className="text-base">Envoi par email</CardTitle>
          <p className="max-w-prose text-sm text-muted-foreground">
            {reminder && toRemind.length > 0
              ? 'La relance part à toutes les personnes invitées, car on ne sait pas qui a répondu.'
              : 'Chaque personne reçoit le lien du questionnaire.'}
          </p>
        </div>
        {targets.length > 0 && (
          <Button
            size="sm"
            variant={reminder ? 'outline' : 'default'}
            disabled={send.isPending}
            onClick={() => handleSend(targets.map((r) => r.id), reminder)}
          >
            {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            {reminder ? 'Relancer' : `Envoyer à ${targets.length} destinataire${targets.length > 1 ? 's' : ''}`}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger les destinataires.</p>
        ) : recipients === undefined ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : recipients.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun destinataire dans cette session.</p>
        ) : (
          <ul className="divide-y">
            {recipients.map((recipient) => (
              <li key={recipient.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{recipient.name}</p>
                  <p className="break-words text-muted-foreground">{stateOf(recipient)}</p>
                  {recipient.last_error && <p className="text-destructive">Échec : {recipient.last_error}</p>}
                </div>
                {recipient.email && recipient.sent_at && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Renvoyer à ${recipient.name}`}
                    disabled={send.isPending}
                    onClick={() => handleSend([recipient.id], false)}
                  >
                    Renvoyer
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
