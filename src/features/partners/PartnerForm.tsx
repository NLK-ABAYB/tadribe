import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { useCompanies } from '@/features/commercial/hooks/use-companies'
import { CONTRIBUTIONS, PARTNER_KINDS, useSavePartnership, type Partnership } from './use-partners'

interface PartnerFormProps {
  initial?: Partial<Partnership>
  /** Entreprises déjà enregistrées comme partenaires. */
  takenCompanies: string[]
  onDone: () => void
}

export function PartnerForm({ initial, takenCompanies, onDone }: PartnerFormProps) {
  const { profile } = useAuthContext()
  const { data: companies } = useCompanies()
  const savePartnership = useSavePartnership()
  const [companyId, setCompanyId] = useState(initial?.company_id ?? '')
  const [name, setName] = useState(initial?.name ?? '')
  const available = companies?.filter((c) => c.id === initial?.company_id || !takenCompanies.includes(c.id)) ?? []

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    if (!name.trim()) {
      toast.error('Donnez le nom du partenaire')
      return
    }
    try {
      await savePartnership.mutateAsync({
        ...(initial?.id && { id: initial.id }),
        organization_id: profile.organization_id,
        company_id: companyId || null,
        name: name.trim(),
        kind: String(values.get('kind')),
        contributions: values.getAll('contributions').map(String),
        signed_on: String(values.get('signed_on')) || null,
        notes: String(values.get('notes')).trim() || null,
        is_active: values.get('is_active') === 'oui',
      })
      toast.success('Partenaire enregistré')
      onDone()
    } catch {
      toast.error('Le partenaire n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-card p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="partner-company">Entreprise du CRM</Label>
          <Select
            id="partner-company"
            value={companyId}
            onChange={(event) => {
              const company = available.find((c) => c.id === event.target.value)
              setCompanyId(event.target.value)
              if (company) setName(company.name)
            }}
          >
            <option value="">Aucune</option>
            {available.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner-name">Nom *</Label>
          <Input id="partner-name" required value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner-kind">Type</Label>
          <Select id="partner-kind" name="kind" defaultValue={initial?.kind ?? 'entreprise'}>
            {Object.entries(PARTNER_KINDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner-signed">Convention signée le</Label>
          <Input id="partner-signed" name="signed_on" type="date" defaultValue={initial?.signed_on ?? ''} />
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Ce que fait ce partenaire</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(CONTRIBUTIONS).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox" name="contributions" value={value} className="h-4 w-4 accent-primary"
                defaultChecked={initial?.contributions?.includes(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
        <div className="space-y-2">
          <Label htmlFor="partner-notes">Notes</Label>
          <Textarea id="partner-notes" name="notes" defaultValue={initial?.notes ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="partner-active">Partenariat en cours</Label>
          <Select id="partner-active" name="is_active" defaultValue={initial?.is_active === false ? 'non' : 'oui'}>
            <option value="oui">Oui</option>
            <option value="non">Non</option>
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={savePartnership.isPending}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
