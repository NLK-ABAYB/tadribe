import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toLines } from '@/lib/lines'
import type { TablesUpdate } from '@/types/supabase'
import type { Subcontractor } from '../hooks/use-subcontractors'

const schema = z
  .object({
    name: z.string().trim().min(1, 'Nom requis'),
    siret: z.string().trim().refine((v) => v === '' || /^\d{14}$/.test(v), 'Le SIRET compte 14 chiffres'),
    contact_name: z.string().trim(),
    contact_email: z.string().trim().email('Email invalide').or(z.literal('')),
    contact_phone: z.string().trim().max(20, '20 caractères au plus'),
    contract_start: z.string(),
    contract_end: z.string(),
    has_quality_charter: z.boolean(),
    is_active: z.boolean(),
    specialties: z.string(),
    notes: z.string().trim(),
  })
  .refine((d) => !d.contract_start || !d.contract_end || d.contract_end >= d.contract_start, {
    path: ['contract_end'],
    message: 'La fin doit suivre le début',
  })

type FormData = z.infer<typeof schema>
export type SubcontractorValues = TablesUpdate<'subcontractors'> & { name: string }

interface SubcontractorFormProps {
  subcontractor?: Subcontractor
  onSubmit: (values: SubcontractorValues) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

export function SubcontractorForm({ subcontractor, onSubmit, onCancel, isSubmitting }: SubcontractorFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: subcontractor?.name ?? '',
      siret: subcontractor?.siret ?? '',
      contact_name: subcontractor?.contact_name ?? '',
      contact_email: subcontractor?.contact_email ?? '',
      contact_phone: subcontractor?.contact_phone ?? '',
      contract_start: subcontractor?.contract_start ?? '',
      contract_end: subcontractor?.contract_end ?? '',
      has_quality_charter: subcontractor?.has_quality_charter ?? false,
      is_active: subcontractor?.is_active ?? true,
      specialties: subcontractor?.specialties?.join('\n') ?? '',
      notes: subcontractor?.notes ?? '',
    },
  })

  const submit = (data: FormData) =>
    onSubmit({
      ...data,
      siret: data.siret || null,
      contact_name: data.contact_name || null,
      contact_email: data.contact_email || null,
      contact_phone: data.contact_phone || null,
      contract_start: data.contract_start || null,
      contract_end: data.contract_end || null,
      specialties: toLines(data.specialties),
      notes: data.notes || null,
    })

  const field = (name: 'name' | 'siret' | 'contact_name' | 'contact_email' | 'contact_phone' | 'contract_start' | 'contract_end', label: string, type = 'text') => (
    <div className="space-y-2">
      <Label htmlFor={`sub-${name}`}>{label}</Label>
      <Input id={`sub-${name}`} type={type} {...register(name)} />
      {errors[name] && <p className="text-sm text-destructive">{errors[name].message}</p>}
    </div>
  )

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field('name', 'Nom ou raison sociale *')}
        {field('siret', 'SIRET')}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {field('contact_name', 'Interlocuteur')}
        {field('contact_email', 'Email', 'email')}
        {field('contact_phone', 'Téléphone', 'tel')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field('contract_start', 'Début du contrat', 'date')}
        {field('contract_end', 'Fin du contrat', 'date')}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="sub-specialties">Domaines d’intervention</Label>
          <Textarea id="sub-specialties" placeholder="Un domaine par ligne" {...register('specialties')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sub-notes">Notes</Label>
          <Textarea id="sub-notes" {...register('notes')} />
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-primary" {...register('has_quality_charter')} />
          Charte qualité signée
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-primary" {...register('is_active')} />
          Collaboration en cours
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
