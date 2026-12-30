import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { emptyToNull, optionalNumber } from '@/lib/form'
import type { Company } from '@/lib/types/database'
import { useOpcos } from '../hooks/use-opcos'
import { suggestOpco } from '../lib/opco'
import { lookupSiret, type CompanyIdentity } from '../lib/siret-lookup'

const companySchema = z.object({
  name: z.string().min(1, 'Le nom est requis'),
  siret: z.string().length(14, 'Le SIRET doit contenir 14 chiffres').regex(/^\d+$/, 'Chiffres uniquement').nullable().or(z.literal('')),
  siren: z.string().length(9, 'Le SIREN doit contenir 9 chiffres').regex(/^\d+$/, 'Chiffres uniquement').nullable().or(z.literal('')),
  email: z.string().email('Email invalide').nullable().or(z.literal('')),
  phone: z.string().nullable().or(z.literal('')),
  website: z.string().nullable().or(z.literal('')),
  naf_code: z.string().nullable().or(z.literal('')),
  workforce_size: optionalNumber,
  idcc: z.string().nullable().or(z.literal('')),
  notes: z.string().nullable().or(z.literal('')),
})

type CompanyFormFields = z.infer<typeof companySchema>
type CompanyFormData = CompanyFormFields & { opco_id: string | null; address?: CompanyIdentity['address'] }

interface CompanyFormProps {
  defaultValues?: Partial<Company>
  onSubmit: (data: CompanyFormData) => Promise<void>
  isSubmitting?: boolean
}

export function CompanyForm({ defaultValues, onSubmit, isSubmitting }: CompanyFormProps) {
  const { data: opcos } = useOpcos()
  // null until someone picks an OPCO: it then follows the collective agreement.
  const [chosenOpco, setChosenOpco] = useState<string | null>(null)
  const [found, setFound] = useState<CompanyIdentity | null>(null)
  const [searching, setSearching] = useState(false)
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof companySchema>, unknown, CompanyFormFields>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: defaultValues?.name ?? '',
      siret: defaultValues?.siret ?? '',
      siren: defaultValues?.siren ?? '',
      email: defaultValues?.email ?? '',
      phone: defaultValues?.phone ?? '',
      website: defaultValues?.website ?? '',
      naf_code: defaultValues?.naf_code ?? '',
      workforce_size: defaultValues?.workforce_size ?? '',
      idcc: defaultValues?.idcc ?? '',
      notes: defaultValues?.notes ?? '',
    },
  })
  const [siret, idcc, nafCode] = useWatch({ control, name: ['siret', 'idcc', 'naf_code'] })
  const suggestion = suggestOpco({ idcc, naf_code: nafCode }, opcos)
  const opcoId = chosenOpco ?? defaultValues?.opco_id ?? (suggestion?.certain ? suggestion.opco.id : '')

  async function complete() {
    const typed = (siret ?? '').replace(/\s/g, '')
    if (!/^\d{14}$/.test(typed)) {
      toast.error('Saisissez d’abord les 14 chiffres du SIRET')
      return
    }
    setSearching(true)
    try {
      const company = await lookupSiret(typed)
      setFound(company)
      if (!company) {
        toast.error('Aucune entreprise trouvée pour ce SIRET')
        return
      }
      const values = {
        name: company.name,
        siren: company.siren,
        naf_code: company.naf_code,
        idcc: company.idccs.length === 1 ? company.idccs[0] : '',
      }
      setValue('siret', typed, { shouldValidate: true })
      // What someone typed is never replaced.
      for (const [field, value] of Object.entries(values) as [keyof typeof values, string][]) {
        if (value && !getValues(field)) setValue(field, value, { shouldDirty: true, shouldValidate: true })
      }
      toast.success('Fiche complétée, vérifiez les informations')
    } catch {
      toast.error('L’annuaire des entreprises ne répond pas, réessayez dans un instant')
    } finally {
      setSearching(false)
    }
  }

  const newAddress = !defaultValues?.address && found?.siret === siret ? found?.address : null

  return (
    <form
      onSubmit={handleSubmit((data) =>
        onSubmit({ ...emptyToNull(data), opco_id: opcoId || null, ...(newAddress && { address: newAddress }) }),
      )}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Nom de l'entreprise *</Label>
          <Input id="name" {...register('name')} />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="siret">SIRET</Label>
          <div className="flex gap-2">
            <Input id="siret" placeholder="12345678901234" {...register('siret')} />
            <Button type="button" variant="outline" onClick={complete} disabled={searching}>
              {searching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Compléter
            </Button>
          </div>
          {newAddress && (
            <p className="text-sm text-muted-foreground">
              Adresse ajoutée : {newAddress.street}, {newAddress.postal_code} {newAddress.city}
            </p>
          )}
          {errors.siret && <p className="text-sm text-destructive">{errors.siret.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="siren">SIREN</Label>
          <Input id="siren" maxLength={9} placeholder="123456789" {...register('siren')} />
          {errors.siren && <p className="text-sm text-destructive">{errors.siren.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="naf_code">Code NAF/APE</Label>
          <Input id="naf_code" placeholder="ex: 8559A" {...register('naf_code')} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" {...register('email')} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Téléphone</Label>
          <Input id="phone" {...register('phone')} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="workforce_size">Effectif</Label>
          <Input id="workforce_size" type="number" min={0} placeholder="ex: 150" {...register('workforce_size')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="idcc">IDCC (convention collective)</Label>
          <Input id="idcc" placeholder="ex: 1486" {...register('idcc')} />
          {found && found.idccs.length > 1 && (
            <p className="text-sm text-muted-foreground">
              Plusieurs conventions déclarées :{' '}
              {found.idccs.map((code) => (
                <Button key={code} type="button" variant="link" className="mr-2 h-auto p-0" onClick={() => setValue('idcc', code)}>
                  {code}
                </Button>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="opco_id">OPCO</Label>
        <select
          id="opco_id"
          className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          value={opcoId}
          onChange={(e) => setChosenOpco(e.target.value)}
        >
          <option value="">Non renseigné</option>
          {opcos?.map((opco) => (
            <option key={opco.id} value={opco.id}>{opco.name}</option>
          ))}
        </select>
        {suggestion && (
          <p className="text-sm text-muted-foreground">
            {suggestion.certain
              ? `D’après la convention collective : ${suggestion.opco.name}.`
              : `Probable d’après l’activité : ${suggestion.opco.name}. À confirmer avec la convention collective.`}
            {suggestion.opco.id !== opcoId && (
              <Button type="button" variant="link" className="ml-1 h-auto p-0" onClick={() => setChosenOpco(suggestion.opco.id)}>
                Choisir {suggestion.opco.name}
              </Button>
            )}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="website">Site web</Label>
        <Input id="website" {...register('website')} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <textarea
          id="notes"
          className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          {...register('notes')}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {defaultValues?.id ? 'Mettre à jour' : 'Créer l\'entreprise'}
        </Button>
      </div>
    </form>
  )
}
