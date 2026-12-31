import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { TablesUpdate } from '@/types/supabase'
import { useUpdateEnrollment, type EnrollmentDetailed } from '../hooks/use-enrollments'
import { withdrawalDeadline } from '../lib/withdrawal'
import { useSignatureRequests } from '@/features/signatures/hooks/use-signature-requests'
import { useContract } from '@/features/contracts/use-contract'

/** Contrat d'un particulier et délai de rétractation. */
export function WithdrawalCard({ enrollment }: { enrollment: EnrollmentDetailed }) {
  const today = toIsoDay(new Date())
  const updateEnrollment = useUpdateEnrollment()
  const { data: contract } = useContract(enrollment.id)
  const { data: requests } = useSignatureRequests('contrat', contract?.id ?? null)
  const [mode, setMode] = useState<'contract' | 'withdrawal' | null>(null)
  const [signedOn, setSignedOn] = useState(enrollment.convention_date ?? today)
  const [chosenRemote, setRemote] = useState(enrollment.contract_remote)
  const remote = chosenRemote ?? contract?.signed_remotely ?? false
  const [withdrawnOn, setWithdrawnOn] = useState(today)

  const deadline = enrollment.retraction_deadline
  const open = !!deadline && today <= deadline
  const startsEarly = !!deadline && !!enrollment.sessions && enrollment.sessions.start_date <= deadline

  async function save(values: TablesUpdate<'enrollments'>, message: string) {
    try {
      await updateEnrollment.mutateAsync({ id: enrollment.id, ...values })
      toast.success(message)
      setMode(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  function saveContract(event: FormEvent) {
    event.preventDefault()
    save(
      {
        convention_signed: true,
        convention_date: signedOn,
        contract_remote: remote,
        retraction_deadline: withdrawalDeadline(signedOn, remote),
      },
      'Contrat enregistré',
    )
  }

  function removeSignature() {
    save(
      { convention_signed: false, convention_date: null, contract_remote: null, retraction_deadline: null },
      'Signature retirée : le contrat peut être modifié',
    )
  }

  function saveWithdrawal(event: FormEvent) {
    event.preventDefault()
    save({ withdrawn_on: withdrawnOn, status: 'annule' }, 'Rétractation enregistrée, inscription annulée')
  }

  const actions = (label: string) => (
    <div className="flex flex-wrap gap-2">
      <Button type="submit" size="sm" disabled={updateEnrollment.isPending}>
        {updateEnrollment.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {label}
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => setMode(null)}>
        Annuler
      </Button>
    </div>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Signature et rétractation</CardTitle>
        <p className="text-sm text-muted-foreground">
          Pour un particulier qui paie sa formation. Pour un dossier CPF, le délai est géré sur Mon Compte Formation.
        </p>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {enrollment.withdrawn_on ? (
          <>
            <p className="font-medium">Rétractation reçue le {formatDay(enrollment.withdrawn_on)}</p>
            <p className="text-muted-foreground">Remboursez sous 14 jours toute somme déjà versée.</p>
          </>
        ) : mode === 'contract' ? (
          <form onSubmit={saveContract} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contract-date">Signé le</Label>
                <Input
                  id="contract-date"
                  type="date"
                  max={today}
                  required
                  value={signedOn}
                  onChange={(event) => setSignedOn(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contract-remote">Signature</Label>
                <Select id="contract-remote" value={remote ? 'oui' : 'non'} onChange={(event) => setRemote(event.target.value === 'oui')}>
                  <option value="non">Dans vos locaux (10 jours)</option>
                  <option value="oui">À distance ou ailleurs (14 jours)</option>
                </Select>
              </div>
            </div>
            {signedOn && (
              <p className="text-muted-foreground">
                Rétractation possible jusqu’au {formatDay(withdrawalDeadline(signedOn, remote))} inclus
              </p>
            )}
            {actions('Enregistrer')}
            {enrollment.convention_signed && contract?.invoices.length === 0 && !requests?.some((r) => r.status === 'signed') && (
              <Button type="button" size="sm" variant="ghost" disabled={updateEnrollment.isPending} onClick={removeSignature}>
                Signature notée par erreur
              </Button>
            )}
          </form>
        ) : mode === 'withdrawal' ? (
          <form onSubmit={saveWithdrawal} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="withdrawal-date">Rétractation envoyée le</Label>
              <Input
                id="withdrawal-date"
                type="date"
                max={today}
                required
                value={withdrawnOn}
                onChange={(event) => setWithdrawnOn(event.target.value)}
              />
            </div>
            {deadline && withdrawnOn > deadline && (
              <p className="text-destructive">Cette date est après la fin du délai, le {formatDay(deadline)}.</p>
            )}
            <p className="text-muted-foreground">L’inscription passera au statut « Annulé ».</p>
            {actions('Enregistrer la rétractation')}
          </form>
        ) : (
          <>
            {!enrollment.convention_date ? (
              <p>Contrat pas encore signé</p>
            ) : (
              <p>
                Contrat signé le {formatDay(enrollment.convention_date)}
                {enrollment.contract_remote && ', à distance ou hors de vos locaux'}
              </p>
            )}
            {deadline && (
              <div className={open ? 'rounded-lg bg-apricot-soft p-4 text-apricot-ink' : 'text-muted-foreground'}>
                {open ? (
                  <>
                    <p className="font-medium">Rétractation possible jusqu’au {formatDay(deadline)} inclus</p>
                    <p>
                      Ne demandez aucun paiement avant cette date. Ensuite, 30 % du prix au maximum, puis le solde au fil de
                      la formation.
                    </p>
                    {startsEarly && <p className="mt-2 font-medium">La session commence avant la fin de ce délai.</p>}
                  </>
                ) : (
                  <p>Délai terminé depuis le {formatDay(deadline)}</p>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setMode('contract')}>
                {enrollment.convention_date ? 'Modifier' : 'Noter la signature'}
              </Button>
              {deadline && enrollment.status !== 'annule' && (
                <Button size="sm" variant="outline" onClick={() => setMode('withdrawal')}>
                  Noter une rétractation
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
