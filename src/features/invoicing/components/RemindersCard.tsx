import { useState } from 'react'
import { BellRing } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { SendDocumentEmailDialog } from '@/features/shared/components/SendDocumentEmailDialog'
import { REMINDER_CHANNELS, REMINDER_LEVELS } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useCreateReminder, useInvoiceRecipient, useReminders } from '../hooks/use-reminders'
import { amountDue } from '../lib/calculations'
import { nextReminderLevel, reminderEmail } from '../lib/reminders'

interface RemindersCardProps {
  invoice: Tables<'invoices'>
  buildPdfBlob: () => Promise<Blob>
}

/** Only shown for an overdue invoice, or one that was chased before it was paid. */
export function RemindersCard({ invoice, buildPdfBlob }: RemindersCardProps) {
  const { profile, organization } = useAuthContext()
  const { data: reminders } = useReminders(invoice.id)
  const { data: recipient } = useInvoiceRecipient(invoice.company_id)
  const createReminder = useCreateReminder()
  const [writing, setWriting] = useState(false)

  const due = amountDue(invoice)
  const overdue = due > 0 && invoice.due_date < toIsoDay(new Date())
  if (!reminders || (!overdue && reminders.length === 0)) return null

  const level = nextReminderLevel(reminders)
  const email = reminderEmail(level, {
    invoice_number: invoice.invoice_number,
    due_date: invoice.due_date,
    due,
    organization: organization?.name ?? '',
    isBusiness: !!invoice.company_id,
  })

  async function record(channel: keyof typeof REMINDER_CHANNELS) {
    if (channel !== 'email' && !confirm(`Enregistrer « ${REMINDER_LEVELS[level]} » à la date d’aujourd’hui ?`)) return
    try {
      await createReminder.mutateAsync({
        invoice_id: invoice.id,
        reminder_level: level,
        sent_at: new Date().toISOString(),
        sent_by: profile?.id ?? null,
        channel,
      })
      if (channel !== 'email') toast.success('Relance enregistrée')
    } catch {
      toast.error('La relance n’a pas été ajoutée à l’historique')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BellRing className="h-4 w-4" />
          Relances
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {reminders.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune relance pour cette facture en retard.</p>
        ) : (
          <ul className="divide-y text-sm">
            {reminders.map((reminder) => (
              <li key={reminder.id} className="flex flex-wrap justify-between gap-x-4 py-2">
                <span className="font-medium">
                  {REMINDER_LEVELS[reminder.reminder_level as keyof typeof REMINDER_LEVELS] ?? 'Relance'}
                </span>
                <span className="text-muted-foreground">
                  {REMINDER_CHANNELS[reminder.channel as keyof typeof REMINDER_CHANNELS] ?? 'Autre moyen'}, le{' '}
                  {formatDay(reminder.sent_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {overdue && (
          <>
            <p className="text-sm">
              À envoyer maintenant : <strong className="font-semibold">{REMINDER_LEVELS[level].toLowerCase()}</strong>
            </p>
            {level === 3 && (
              <p className="text-sm text-muted-foreground">
                Pour une mise en demeure, doublez l’email d’une lettre recommandée avec accusé de réception : elle prouve
                la date de réception.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setWriting(true)}>
                Relancer par email
              </Button>
              <Button size="sm" variant="outline" disabled={createReminder.isPending} onClick={() => record('telephone')}>
                Relance faite par téléphone
              </Button>
              <Button size="sm" variant="outline" disabled={createReminder.isPending} onClick={() => record('courrier')}>
                Relance faite par courrier
              </Button>
            </div>
          </>
        )}
        <SendDocumentEmailDialog
          open={writing}
          onClose={() => setWriting(false)}
          onSent={() => record('email')}
          documentType="facture"
          documentId={invoice.id}
          pdfFilename={`${invoice.invoice_number}.pdf`}
          buildPdfBlob={buildPdfBlob}
          defaultTo={recipient}
          defaultSubject={email.subject}
          defaultBody={email.body}
        />
      </CardContent>
    </Card>
  )
}
