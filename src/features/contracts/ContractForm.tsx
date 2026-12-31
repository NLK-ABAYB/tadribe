import { useState, type FormEvent } from 'react'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { withdrawalDeadline } from '@/features/enrollments/lib/withdrawal'
import { addDays, formatDay, toIsoDay } from '@/lib/dates'
import { installmentsProblem, proposeInstallments, readInstallments, type Installment } from './installments'
import { useSaveContract, type ContractSource, type TrainingContract } from './use-contract'

const DEFAULT_DROPOUT =
  'Si le stagiaire abandonne la formation pour un autre motif que la force majeure, seules les heures de formation déjà dispensées sont dues, en proportion du prix total.'

interface ContractFormProps {
  enrollmentId: string
  /** Date de signature déjà notée, sinon aujourd'hui sert au calcul. */
  signedOn: string | null
  contract: TrainingContract | null
  source: ContractSource
  clauses: Pick<TrainingContract, 'dropout_terms' | 'mediator'> | null
  tvaExempt: boolean
  onClose: () => void
}

type Line = { due_on: string; amount: string }
const toLines = (installments: Installment[]): Line[] =>
  installments.map(({ due_on, amount }) => ({ due_on, amount: String(amount) }))

export function ContractForm({ enrollmentId, signedOn, contract, source, clauses, tvaExempt, onClose }: ContractFormProps) {
  const { start_date: start, end_date: end, trainers: trainer, formations: formation } = source.sessions
  const save = useSaveContract(enrollmentId)
  const defaultRate = tvaExempt ? 0 : 20
  const formationPrice =
    formation.price_ttc ?? (formation.price_ht && Math.round(formation.price_ht * (100 + defaultRate)) / 100)

  const [price, setPrice] = useState(String(contract?.price_ttc ?? formationPrice ?? ''))
  const [rate, setRate] = useState(String(contract?.tva_rate ?? defaultRate))
  const [remote, setRemote] = useState(contract?.signed_remotely ?? true)
  const [credentials, setCredentials] = useState(
    contract?.trainer_credentials ??
      (trainer ? [`${trainer.first_name} ${trainer.last_name}`, ...(trainer.specialties ?? [])].join(', ') : ''),
  )
  const [dropout, setDropout] = useState(contract?.dropout_terms ?? clauses?.dropout_terms ?? DEFAULT_DROPOUT)
  const [mediator, setMediator] = useState((contract ? contract.mediator : clauses?.mediator) ?? '')

  const earliestFor = (isRemote: boolean) => addDays(withdrawalDeadline(signedOn ?? toIsoDay(new Date()), isRemote), 1)
  const terms = { total: Number(price), start, end, earliest: earliestFor(remote) }
  const [lines, setLines] = useState<Line[]>(() =>
    toLines(contract ? readInstallments(contract.installments) : proposeInstallments(terms, 2)),
  )

  const installments = lines.map((line) => ({ due_on: line.due_on, amount: Number(line.amount) }))
  const problem = installmentsProblem(installments, terms)
  const setLine = (index: number, values: Partial<Line>) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, ...values } : line)))
  const propose = (changes: Partial<typeof terms>) =>
    setLines(toLines(proposeInstallments({ ...terms, ...changes }, lines.length)))

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (problem) return
    try {
      await save.mutateAsync({
        price_ttc: terms.total,
        tva_rate: Number(rate),
        signed_remotely: remote,
        trainer_credentials: credentials.trim(),
        dropout_terms: dropout.trim(),
        mediator: mediator.trim() || null,
        installments,
      })
      toast.success('Contrat enregistré')
      onClose()
    } catch (error) {
      toast.error((error as { message?: string }).message ?? 'Le contrat n’a pas pu être enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="contract-price">Prix payé par la personne (TTC)</Label>
          <Input
            id="contract-price"
            type="number"
            min={0.01}
            step={0.01}
            required
            value={price}
            onChange={(event) => {
              setPrice(event.target.value)
              propose({ total: Number(event.target.value) })
            }}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contract-rate">TVA</Label>
          <Select id="contract-rate" value={rate} onChange={(event) => setRate(event.target.value)}>
            <option value="0">Exonéré</option>
            <option value="20">20 %</option>
            {!['0', '20'].includes(rate) && <option value={rate}>{rate} %</option>}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="contract-mode">Signature</Label>
          <Select
            id="contract-mode"
            value={remote ? 'oui' : 'non'}
            onChange={(event) => {
              const next = event.target.value === 'oui'
              setRemote(next)
              propose({ earliest: earliestFor(next) })
            }}
          >
            <option value="oui">À distance ou ailleurs (14 jours)</option>
            <option value="non">Dans vos locaux (10 jours)</option>
          </Select>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-1 text-sm font-medium">Échéancier</legend>
        <p className="text-sm text-muted-foreground">
          Premier paiement possible le {formatDay(terms.earliest)}
          {signedOn ? '' : ', si le contrat est signé aujourd’hui'}. La formation va du {formatDay(start)} au {formatDay(end)}.
        </p>
        {lines.map((line, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input
              type="date"
              aria-label={`Date de l’échéance ${i + 1}`}
              className="min-w-0 sm:w-44"
              value={line.due_on}
              onChange={(event) => setLine(i, { due_on: event.target.value })}
            />
            <Input
              type="number"
              min={0.01}
              step={0.01}
              aria-label={`Montant de l’échéance ${i + 1}`}
              className="min-w-0 sm:w-36"
              value={line.amount}
              onChange={(event) => setLine(i, { amount: event.target.value })}
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={`Retirer l’échéance ${i + 1}`}
              disabled={lines.length === 1}
              onClick={() => setLines(lines.filter((_, index) => index !== i))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={lines.length >= 24}
            onClick={() => setLines(toLines(proposeInstallments(terms, lines.length + 1)))}
          >
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une échéance
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => propose({})}>
            Répartir à nouveau
          </Button>
        </div>
        {problem && <p role="alert" className="text-sm text-destructive">{problem}</p>}
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="contract-credentials">Intervenants : diplômes, titres ou références</Label>
        <Textarea id="contract-credentials" rows={2} required value={credentials} onChange={(event) => setCredentials(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="contract-dropout">Conditions en cas d’abandon</Label>
        <Textarea id="contract-dropout" rows={3} required value={dropout} onChange={(event) => setDropout(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="contract-mediator">Médiateur de la consommation</Label>
        <Input
          id="contract-mediator"
          placeholder="Nom, adresse, site internet"
          value={mediator}
          onChange={(event) => setMediator(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Obligatoire dès que vous vendez à des particuliers. Repris dans vos prochains contrats, comme les conditions d’abandon.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={save.isPending || !!problem}>
          {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer le contrat
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
