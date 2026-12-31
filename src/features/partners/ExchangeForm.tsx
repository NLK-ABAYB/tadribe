import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toIsoDay } from '@/lib/dates'
import { EXCHANGE_KINDS, useSaveExchange, type PartnerExchange, type Partnership } from './use-partners'

interface ExchangeFormProps {
  partnership: Partnership
  exchange?: PartnerExchange
  onDone: () => void
}

export function ExchangeForm({ partnership, exchange, onDone }: ExchangeFormProps) {
  const saveExchange = useSaveExchange()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const summary = String(values.get('summary')).trim()
    if (!summary) {
      toast.error('Résumez ce qui a été dit')
      return
    }
    try {
      await saveExchange.mutateAsync({
        ...(exchange && { id: exchange.id }),
        organization_id: partnership.organization_id,
        partnership_id: partnership.id,
        held_on: String(values.get('held_on')),
        kind: String(values.get('kind')),
        summary,
        outcome: String(values.get('outcome')).trim() || null,
      })
      toast.success('Échange enregistré')
      onDone()
    } catch {
      toast.error('L’échange n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="exchange-date">Date *</Label>
          <Input id="exchange-date" name="held_on" type="date" required max={toIsoDay(new Date())} defaultValue={exchange?.held_on ?? toIsoDay(new Date())} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exchange-kind">Type</Label>
          <Select id="exchange-kind" name="kind" defaultValue={exchange?.kind ?? 'reunion'}>
            {Object.entries(EXCHANGE_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="exchange-summary">Compte rendu *</Label>
        <Textarea id="exchange-summary" name="summary" required defaultValue={exchange?.summary} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="exchange-outcome">Ce que cela change dans vos formations</Label>
        <Textarea id="exchange-outcome" name="outcome" defaultValue={exchange?.outcome ?? ''} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saveExchange.isPending}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
