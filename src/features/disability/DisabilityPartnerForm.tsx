import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { toIsoDay } from '@/lib/dates'
import { MISSIONS, useSaveDisabilityPartner, type DisabilityPartner } from './use-disability'

interface DisabilityPartnerFormProps {
  initial: Partial<DisabilityPartner>
  /** Page où trouver les coordonnées locales. */
  lookup?: string
  onDone: () => void
}

export function DisabilityPartnerForm({ initial, lookup, onDone }: DisabilityPartnerFormProps) {
  const { profile } = useAuthContext()
  const savePartner = useSaveDisabilityPartner()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    const name = text('name')
    if (!name) {
      toast.error('Donnez le nom du partenaire')
      return
    }
    const website = text('website')
    try {
      await savePartner.mutateAsync({
        ...(initial.id && { id: initial.id }),
        organization_id: profile.organization_id,
        name,
        missions: values.getAll('missions').map(String),
        contact_name: text('contact_name'),
        phone: text('phone'),
        email: text('email'),
        website: website && !/^https?:\/\//i.test(website) ? `https://${website}` : website,
        notes: text('notes'),
        is_active: values.get('is_active') !== 'non',
        checked_on: toIsoDay(new Date()),
      })
      toast.success('Partenaire enregistré')
      onDone()
    } catch {
      toast.error('Le partenaire n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-4">
      {lookup && (
        <p className="text-sm">
          Les coordonnées changent selon votre territoire.{' '}
          <a href={lookup} target="_blank" rel="noreferrer" className="font-medium text-primary underline underline-offset-4">
            Trouver votre interlocuteur
          </a>
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="dp-name">Nom *</Label>
          <Input id="dp-name" name="name" required defaultValue={initial.name} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dp-contact">Personne à contacter</Label>
          <Input id="dp-contact" name="contact_name" defaultValue={initial.contact_name ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dp-phone">Téléphone</Label>
          <Input id="dp-phone" name="phone" type="tel" defaultValue={initial.phone ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dp-email">Email</Label>
          <Input id="dp-email" name="email" type="email" defaultValue={initial.email ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="dp-website">Site internet</Label>
          <Input id="dp-website" name="website" defaultValue={initial.website ?? ''} />
        </div>
        {initial.id && (
          <div className="space-y-2">
            <Label htmlFor="dp-active">Toujours mobilisable</Label>
            <Select id="dp-active" name="is_active" defaultValue={initial.is_active === false ? 'non' : 'oui'}>
              <option value="oui">Oui</option>
              <option value="non">Non</option>
            </Select>
          </div>
        )}
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Ce qu’il peut faire</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(MISSIONS).map(([value, label]) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox" name="missions" value={value} className="h-4 w-4 shrink-0 accent-primary"
                defaultChecked={initial.missions?.includes(value)}
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-2">
        <Label htmlFor="dp-notes">Quand et comment le solliciter</Label>
        <Textarea id="dp-notes" name="notes" defaultValue={initial.notes ?? ''} />
        <p className="text-xs text-muted-foreground">Lisible par les formateurs : ne notez aucune information sur un stagiaire.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={savePartner.isPending}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
