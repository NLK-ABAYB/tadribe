import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Wallet } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { PAYMENT_METHODS, REMINDER_LEVELS } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useInvoices } from '../hooks/use-invoices'
import { useLastReminders } from '../hooks/use-reminders'
import { useAllPayments } from '../hooks/use-payments'
import { amountDue, formatEuros, signed } from '../lib/calculations'

function describeReminder(reminder: Tables<'payment_reminders'> | undefined): string {
  if (!reminder) return ', pas encore relancée'
  const level = REMINDER_LEVELS[reminder.reminder_level as keyof typeof REMINDER_LEVELS] ?? 'Relance'
  return `, ${level.toLowerCase()} le ${formatDay(reminder.sent_at)}`
}

export function PaymentsPage() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const { data: payments, isLoading, isError } = useAllPayments(year)
  const { data: invoices } = useInvoices()
  const { data: reminders } = useLastReminders()

  const today = toIsoDay(new Date())
  const overdue = (invoices ?? [])
    .filter((invoice) => invoice.due_date < today && amountDue(invoice) > 0)
    .sort((a, b) => a.due_date.localeCompare(b.due_date))
  const received = (payments ?? []).reduce(
    (sum, payment) => sum + (payment.invoices ? signed(payment.invoices, payment.amount) : payment.amount),
    0,
  )

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Paiements' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Paiements</h1>
          <p className="text-muted-foreground">Les règlements reçus et les factures en retard</p>
        </div>
        <Select
          className="sm:w-32"
          aria-label="Année"
          value={year}
          onChange={(event) => setYear(Number(event.target.value))}
        >
          {[0, 1, 2, 3, 4].map((offset) => (
            <option key={offset}>{currentYear - offset}</option>
          ))}
        </Select>
      </div>

      {overdue.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              En retard : {formatEuros(overdue.reduce((sum, invoice) => sum + amountDue(invoice), 0))}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {overdue.map((invoice) => (
                <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
                  <Link to={`/dashboard/factures/${invoice.id}`} className="font-medium text-primary hover:underline">
                    {invoice.invoice_number}
                  </Link>
                  <span className="text-muted-foreground">Échéance le {formatDay(invoice.due_date)}
                    {reminders && describeReminder(reminders[invoice.id])}
                  </span>
                  <span className="font-medium">{formatEuros(amountDue(invoice))}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les paiements.</p>
      ) : !payments?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Wallet className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucun paiement en {year}</h2>
          <p className="mt-1 text-sm text-muted-foreground">Enregistrez un règlement depuis la facture concernée</p>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Encaissé en {year} : {formatEuros(received)}
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Facture</th>
                  <th className="py-2 pr-4 font-medium">Client</th>
                  <th className="py-2 pr-4 font-medium">Mode</th>
                  <th className="py-2 pr-4 font-medium">Référence</th>
                  <th className="py-2 text-right font-medium">Montant</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((payment) => (
                  <tr key={payment.id} className="border-b last:border-0">
                    <td className="whitespace-nowrap py-2 pr-4">{formatDay(payment.payment_date)}</td>
                    <td className="whitespace-nowrap py-2 pr-4">
                      <Link to={`/dashboard/factures/${payment.invoice_id}`} className="text-primary hover:underline">
                        {payment.invoices?.invoice_number ?? 'Facture'}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">{payment.payer_name || payment.invoices?.recipient_name || '—'}</td>
                    <td className="py-2 pr-4">
                      {PAYMENT_METHODS[payment.payment_method as keyof typeof PAYMENT_METHODS] ??
                        payment.payment_method ??
                        '—'}
                    </td>
                    <td className="py-2 pr-4">{payment.reference ?? '—'}</td>
                    <td className="whitespace-nowrap py-2 text-right font-medium">
                      {formatEuros(payment.invoices ? signed(payment.invoices, payment.amount) : payment.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
