import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import type { EnrollmentDetailed } from '@/features/enrollments/hooks/use-enrollments'
import { withdrawalDeadline } from '@/features/enrollments/lib/withdrawal'
import { formatEuros } from '@/features/invoicing/lib/calculations'
import { SignatureRequestPanel } from '@/features/signatures/components/SignatureRequestPanel'
import { OPEN_STATUSES, useSignatureRequests } from '@/features/signatures/hooks/use-signature-requests'
import { saveBlob } from '@/features/welcome/address'
import { INVOICE_STATUSES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import { ContractForm } from './ContractForm'
import { readInstallments } from './installments'
import { useContract, useContractSource, useInvoiceInstallment, useLastClauses } from './use-contract'

/** Contrat d'un particulier : préparation, PDF, signature à distance et facturation des échéances. */
export function ContractCard({ enrollment }: { enrollment: EnrollmentDetailed }) {
  const { organization } = useAuthContext()
  const { data: contract, isLoading, isError } = useContract(enrollment.id)
  const { data: source } = useContractSource(enrollment.id)
  const { data: requests } = useSignatureRequests('contrat', contract?.id ?? null)
  const clauses = useLastClauses(contract === null)
  const invoice = useInvoiceInstallment()
  const [editing, setEditing] = useState(false)
  const [building, setBuilding] = useState(false)

  const today = toIsoDay(new Date())
  const signed = enrollment.convention_signed === true
  const cancelled = enrollment.status === 'annule' || enrollment.status === 'abandonne'
  const beingSigned = !!requests?.some((request) => OPEN_STATUSES.includes(request.status))
  const canInvoice = signed && !cancelled && !!enrollment.retraction_deadline && enrollment.retraction_deadline < today
  const installments = contract ? readInstallments(contract.installments) : []
  const outdated =
    !!contract && !signed && !cancelled && installments[0]?.due_on <= withdrawalDeadline(today, contract.signed_remotely)
  const ready = !!source && !!organization && !clauses.isLoading

  async function buildPdf(): Promise<Blob> {
    if (!contract || !source || !organization) throw new Error('Contrat non disponible')
    const { contractBlob } = await import('./contract-pdf')
    return contractBlob(contract, source, organization)
  }

  async function download() {
    setBuilding(true)
    try {
      saveBlob(await buildPdf(), `contrat-${contract!.reference}.pdf`)
    } catch {
      toast.error('Le contrat n’a pas pu être créé')
    } finally {
      setBuilding(false)
    }
  }

  async function handleInvoice(number: number) {
    try {
      await invoice.mutateAsync({ contractId: contract!.id, number })
      toast.success('Facture créée en brouillon')
    } catch (error) {
      toast.error((error as { message?: string }).message ?? 'La facture n’a pas pu être créée')
    }
  }

  return (
    <>
      <Card className="md:col-span-2">
        <CardHeader>
          <CardTitle className="text-base">Contrat de formation{contract && ` ${contract.reference}`}</CardTitle>
          {!contract && !editing && (
            <p className="text-sm text-muted-foreground">
              Obligatoire quand une personne paie elle-même sa formation. Il fixe le prix et les dates de paiement.
            </p>
          )}
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {isLoading ? (
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          ) : isError ? (
            <p className="text-destructive">Le contrat n’a pas pu être lu.</p>
          ) : editing && source && organization ? (
            <ContractForm
              enrollmentId={enrollment.id}
              signedOn={signed ? enrollment.convention_date : null}
              contract={contract ?? null}
              source={source}
              clauses={clauses.data ?? null}
              tvaExempt={organization.tva_exempt ?? false}
              onClose={() => setEditing(false)}
            />
          ) : !contract ? (
            !cancelled && (
              <Button size="sm" disabled={!ready} onClick={() => setEditing(true)}>
                Préparer le contrat
              </Button>
            )
          ) : (
            <>
              <p>
                <span className="text-lg font-semibold">{formatEuros(contract.price_ttc)}</span>{' '}
                <span className="text-muted-foreground">
                  {contract.tva_rate > 0 ? 'TTC' : 'net de taxe'}, en {installments.length} paiement
                  {installments.length > 1 && 's'}
                </span>
              </p>
              <ul className="divide-y border-y">
                {installments.map((line, i) => {
                  const billed = contract.invoices.find((row) => row.contract_installment === i + 1)
                  return (
                    <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <span>
                        <span className="font-medium">{formatEuros(line.amount)}</span>{' '}
                        <span className="text-muted-foreground">le {formatDay(line.due_on)}</span>
                      </span>
                      {billed ? (
                        <span className="flex items-center gap-2">
                          <Link to={`/dashboard/factures/${billed.id}`} className="text-primary hover:underline">
                            {billed.invoice_number}
                          </Link>
                          {billed.status && <Badge variant="secondary">{INVOICE_STATUSES[billed.status]}</Badge>}
                        </span>
                      ) : canInvoice ? (
                        <Button size="sm" variant="outline" disabled={invoice.isPending} onClick={() => handleInvoice(i + 1)}>
                          Créer la facture
                        </Button>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
              {!canInvoice && !cancelled && (
                <p className="text-muted-foreground">
                  Les factures se créent ici, une fois le contrat signé et le délai de rétractation terminé.
                </p>
              )}
              {outdated && !beingSigned && (
                <p className="text-destructive">
                  La première échéance tombe maintenant pendant le délai de rétractation. Modifiez le contrat avant de le faire signer.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!ready || building} onClick={download}>
                  {building ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                  PDF
                </Button>
                {!signed && !cancelled && !beingSigned && contract.invoices.length === 0 && (
                  <Button size="sm" variant="outline" disabled={!ready} onClick={() => setEditing(true)}>
                    Modifier
                  </Button>
                )}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {contract && !editing && !cancelled && ready && (requests?.length || (!signed && contract.signed_remotely)) ? (
        <SignatureRequestPanel
          documentType="contrat"
          documentId={contract.id}
          documentName={`Contrat de formation ${contract.reference}`}
          buildPdfBlob={buildPdf}
          defaultClient={enrollment.beneficiaries}
        />
      ) : null}
    </>
  )
}
