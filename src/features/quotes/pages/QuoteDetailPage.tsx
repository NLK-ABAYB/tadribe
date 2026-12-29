import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { pdf } from '@react-pdf/renderer'
import { Loader2, Download, Send, CheckCircle, XCircle, FileText, Receipt, Mail, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { useQuote, useQuoteLines, useUpdateQuote } from '../hooks/use-quotes'
import { useCreateInvoice } from '@/features/invoicing/hooks/use-invoices'
import { useNextInvoiceNumber } from '@/features/invoicing/hooks/use-invoices'
import { useCreateConvention, useNextConventionRef } from '@/features/conventions/hooks/use-conventions'
import { QuotePDF } from '../templates/QuotePDF'
import { toPDFOrgInfo, readOrgSettings } from '@/features/shared/pdf/org-info'
import { SendDocumentEmailDialog } from '@/features/shared/components/SendDocumentEmailDialog'
import { DocumentEmailsHistory } from '@/features/shared/components/DocumentEmailsHistory'
import { SignatureRequestPanel } from '@/features/signatures/components/SignatureRequestPanel'
import { useSealDocument, useLatestDocumentSeal } from '@/features/audit/hooks/use-document-seal'
import { QUOTE_STATUS_LABELS, type QuoteStatus } from '../types'

const STATUS_VARIANT: Record<QuoteStatus, 'default' | 'secondary' | 'success' | 'warning' | 'destructive' | 'outline'> = {
  draft: 'secondary',
  sent: 'default',
  accepted: 'success',
  rejected: 'destructive',
  expired: 'outline',
  converted: 'success',
}

export function QuoteDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { profile, organization } = useAuthContext()
  const { data: quote, isLoading } = useQuote(id)
  const { data: lines } = useQuoteLines(id)
  const updateQuote = useUpdateQuote()
  const createInvoice = useCreateInvoice()
  const { data: nextInvoiceNumber } = useNextInvoiceNumber()
  const createConvention = useCreateConvention()
  const { data: nextConventionRef } = useNextConventionRef()
  const sealDocument = useSealDocument()
  const { data: latestSeal } = useLatestDocumentSeal('quote', id)
  const [showEmailDialog, setShowEmailDialog] = useState(false)

  const fmt = (n: number) =>
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!quote) {
    return <p className="text-center text-muted-foreground py-12">Devis non trouvé</p>
  }

  async function buildQuotePdfBlob(): Promise<Blob> {
    if (!organization || !quote || !lines) throw new Error('Devis non disponible')
    const settings = readOrgSettings(organization.settings)
    return pdf(
      <QuotePDF
        quote={{
          quote_number: quote.quote_number,
          created_at: quote.created_at,
          valid_until: quote.valid_until,
          subtotal_ht: quote.subtotal_ht,
          tax_rate: quote.tax_rate,
          tax_amount: quote.tax_amount,
          total_ttc: quote.total_ttc,
          terms: quote.terms,
        }}
        lines={lines}
        organization={toPDFOrgInfo(organization)}
        company={{
          name: quote.companies?.name ?? '',
          siret: quote.companies?.siret ?? null,
        }}
        legalMentions={settings.legal_mentions ?? null}
      />,
    ).toBlob()
  }

  async function handleDownloadPDF() {
    if (!quote) return
    const blob = await buildQuotePdfBlob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${quote.quote_number}.pdf`
    a.click()
    URL.revokeObjectURL(url)
    if (profile?.organization_id) {
      sealDocument.mutate({
        organizationId: profile.organization_id,
        documentType: 'quote',
        documentId: quote.id,
        blob,
        sealedBy: profile.id,
      })
    }
  }

  async function handleStatusChange(status: QuoteStatus) {
    if (!quote) return
    const patch: Record<string, unknown> = { status }
    if (status === 'sent') patch.sent_at = new Date().toISOString()
    if (status === 'accepted') patch.accepted_at = new Date().toISOString()
    if (status === 'rejected') patch.rejected_at = new Date().toISOString()
    try {
      await updateQuote.mutateAsync({ id: quote.id, ...patch })
      toast.success(`Devis marqué ${QUOTE_STATUS_LABELS[status].toLowerCase()}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur')
    }
  }

  async function handleConvertToConvention() {
    if (!quote || !nextConventionRef || !organization) return
    try {
      const convention = await createConvention.mutateAsync({
        organization_id: quote.organization_id,
        reference: nextConventionRef,
        company_id: quote.company_id,
        type: 'intra',
        status: 'draft',
        amount_ht: quote.subtotal_ht,
        terms: quote.terms,
        start_date: null,
        end_date: null,
      })
      await updateQuote.mutateAsync({ id: quote.id, converted_convention_id: convention.id } as never)
      toast.success('Convention créée')
      navigate(`/dashboard/conventions/${convention.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la conversion')
    }
  }

  async function handleConvertToInvoice() {
    if (!quote || !lines || !nextInvoiceNumber || !organization) return
    try {
      const invoice = await createInvoice.mutateAsync({
        invoice_number: nextInvoiceNumber,
        company_id: quote.company_id,
        recipient_name: quote.companies?.name ?? '',
        tva_rate: quote.tax_rate,
        issue_date: new Date().toISOString().slice(0, 10),
        due_date: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().slice(0, 10),
        notes: `Converti depuis devis ${quote.quote_number}`,
        lines: lines.map(({ description, quantity, unit_price_ht, formation_id }) => ({
          description,
          quantity,
          unit_price_ht,
          formation_id,
        })),
      })
      await updateQuote.mutateAsync({
        id: quote.id,
        status: 'converted',
        converted_invoice_id: invoice.id,
      })
      toast.success('Converti en facture')
      navigate(`/dashboard/factures/${invoice.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la conversion')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Devis', href: '/dashboard/devis' }, { label: quote.quote_number }]} />

      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-start">
        <div className="flex-1">
          <h1 className="text-3xl font-semibold tracking-tight">{quote.quote_number}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={STATUS_VARIANT[quote.status] ?? 'secondary'}>
              {QUOTE_STATUS_LABELS[quote.status]}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {quote.companies?.name ?? '—'}
            </span>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleDownloadPDF}>
            <Download className="mr-2 h-4 w-4" />
            PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowEmailDialog(true)}>
            <Mail className="mr-2 h-4 w-4" />
            Envoyer
          </Button>
          {quote.status === 'draft' && (
            <Button size="sm" onClick={() => handleStatusChange('sent')}>
              <Send className="mr-2 h-4 w-4" />
              Envoyer
            </Button>
          )}
          {quote.status === 'sent' && (
            <>
              <Button size="sm" onClick={() => handleStatusChange('accepted')}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Marquer accepté
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleStatusChange('rejected')}>
                <XCircle className="mr-2 h-4 w-4" />
                Marquer refusé
              </Button>
            </>
          )}
          {quote.status === 'accepted' && (
            <>
              <Button size="sm" onClick={handleConvertToInvoice} disabled={createInvoice.isPending}>
                <Receipt className="mr-2 h-4 w-4" />
                Convertir en facture
              </Button>
              <Button size="sm" variant="outline" onClick={handleConvertToConvention} disabled={createConvention.isPending}>
                <FileText className="mr-2 h-4 w-4" />
                Convertir en convention
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-muted-foreground">Total HT</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fmt(quote.subtotal_ht)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-muted-foreground">TVA ({quote.tax_rate}%)</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{fmt(quote.tax_amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm text-muted-foreground">Total TTC</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{fmt(quote.total_ttc)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lignes du devis</CardTitle>
        </CardHeader>
        <CardContent>
          {!lines?.length ? (
            <p className="text-sm text-muted-foreground">Aucune ligne</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Description</th>
                  <th className="text-center py-2">Qté</th>
                  <th className="text-right py-2">Prix unit. HT</th>
                  <th className="text-right py-2">Total HT</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id} className="border-b last:border-0">
                    <td className="py-2">{line.description}</td>
                    <td className="text-center">{line.quantity}</td>
                    <td className="text-right">{fmt(line.unit_price_ht)}</td>
                    <td className="text-right font-medium">{fmt(line.total_ht)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {quote.terms && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Conditions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{quote.terms}</p>
          </CardContent>
        </Card>
      )}

      <SignatureRequestPanel
        documentType="devis"
        documentId={quote.id}
        documentName={`Devis ${quote.quote_number}`}
        companyId={quote.company_id}
        defaultClient={quote.contacts}
        buildPdfBlob={buildQuotePdfBlob}
      />

      <DocumentEmailsHistory documentType="devis" documentId={quote.id} />

      {latestSeal && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-green-600" />
          <span>
            Dernier sceau SHA-256 émis le{' '}
            {new Date(latestSeal.sealed_at).toLocaleString('fr-FR')} —{' '}
            <a
              href={`/verifier/${latestSeal.verification_token}`}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-foreground"
            >
              vérifier l'authenticité
            </a>
          </span>
        </div>
      )}

      <SendDocumentEmailDialog
        open={showEmailDialog}
        onClose={() => setShowEmailDialog(false)}
        documentType="devis"
        documentId={quote.id}
        pdfFilename={`${quote.quote_number}.pdf`}
        buildPdfBlob={buildQuotePdfBlob}
        defaultTo={null}
        defaultSubject={`Devis ${quote.quote_number} — ${organization?.name ?? ''}`}
        defaultBody={`Bonjour,\n\nVeuillez trouver ci-joint le devis ${quote.quote_number} d'un montant de ${fmt(quote.total_ttc)} TTC.\n\nCe devis est valable ${quote.valid_until ? `jusqu'au ${new Date(quote.valid_until).toLocaleDateString('fr-FR')}` : '30 jours'}.\n\nN'hésitez pas à revenir vers nous pour toute question.\n\nCordialement,\n${organization?.name ?? ''}`}
      />
    </div>
  )
}
