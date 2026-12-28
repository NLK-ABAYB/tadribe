import { useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { InvoiceForm } from '../components/InvoiceForm'
import { InvoiceWorkflow } from '../components/InvoiceWorkflow'
import { useCreateInvoice, useNextInvoiceNumber } from '../hooks/use-invoices'
import { useAuthContext } from '@/features/auth/auth-context'

export function InvoiceEditPage() {
  const { profile, organization } = useAuthContext()
  const createInvoice = useCreateInvoice()
  const { data: nextNumber, isLoading: numberLoading } = useNextInvoiceNumber()
  const navigate = useNavigate()

  async function handleSubmit(data: Record<string, unknown>) {
    if (!profile?.organization_id) return
    const lines = data.lines as Array<{ description: string; quantity: number; unit_price_ht: number }>
    const totalHt = lines.reduce((sum, l) => sum + l.quantity * l.unit_price_ht, 0)
    const tvaRate = (data.tva_rate as number) || 0
    const tvaAmount = totalHt * tvaRate / 100
    const totalTtc = totalHt + tvaAmount

    try {
      await createInvoice.mutateAsync({
        organization_id: profile.organization_id,
        invoice_number: data.invoice_number as string,
        invoice_type: data.invoice_type as string,
        recipient_name: (data.recipient_name as string) || '',
        company_id: (data.company_id as string) || null,
        issue_date: data.issue_date as string,
        due_date: data.due_date as string,
        total_ht: totalHt,
        tva_rate: tvaRate,
        tva_amount: tvaAmount,
        total_ttc: totalTtc,
        nda_mention: (data.nda_mention as string) || null,
        tva_mention: (data.tva_mention as string) || null,
        notes: (data.notes as string) || null,
      } as never)
      toast.success('Facture créée')
      navigate('/dashboard/factures')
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
