import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { InvoiceForm, type InvoiceFormData } from '../components/InvoiceForm'
import { InvoiceWorkflow } from '../components/InvoiceWorkflow'
import { useCreateInvoice, useNextInvoiceNumber } from '../hooks/use-invoices'
import { useAuthContext } from '@/features/auth/auth-context'

export function InvoiceEditPage() {
  const { profile, organization } = useAuthContext()
  const createInvoice = useCreateInvoice()
  const { data: nextNumber, isLoading: numberLoading } = useNextInvoiceNumber()
  const navigate = useNavigate()

  async function handleSubmit(data: InvoiceFormData) {
    if (!profile?.organization_id) return
    try {
      const invoice = await createInvoice.mutateAsync({
        invoice_number: data.invoice_number,
        invoice_type: data.invoice_type,
        recipient_name: data.recipient_name || '',
        company_id: data.company_id,
        issue_date: data.issue_date,
        due_date: data.due_date,
        tva_rate: data.tva_rate,
        nda_mention: data.nda_mention || null,
        tva_mention: data.tva_mention || null,
        notes: data.notes || null,
        lines: data.lines,
      })
      toast.success('Facture créée')
      navigate(`/dashboard/factures/${invoice.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  if (numberLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Factures', href: '/dashboard/factures' }, { label: 'Nouvelle facture' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Nouvelle facture</h1>
        <p className="text-muted-foreground">
          Créez un devis ou une facture au format légal français
        </p>
      </div>

      <InvoiceWorkflow currentStep="devis" />

      <Card>
        <CardHeader>
          <CardTitle>Détails de la facture</CardTitle>
        </CardHeader>
        <CardContent>
          <InvoiceForm
            defaultValues={{ invoice_number: nextNumber }}
            tvaExempt={organization?.tva_exempt ?? false}
            ndaNumber={organization?.nda ?? undefined}
            onSubmit={handleSubmit}
            isSubmitting={createInvoice.isPending}
          />
        </CardContent>
      </Card>
    </div>
  )
}
