import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { COMPLAINANT_TYPES, COMPLAINT_CATEGORIES, COMPLAINT_SEVERITIES } from '@/lib/constants'

const schema = z.object({
  subject: z.string().trim().min(1, 'Objet requis'),
  description: z.string().trim().min(1, 'Décrivez les faits rapportés'),
  complainant_type: z.string(),
  complainant_name: z.string(),
  category: z.string(),
  severity: z.enum(['faible', 'moyenne', 'haute', 'critique']),
})

export type ComplaintFormData = z.infer<typeof schema>

interface ComplaintFormProps {
  onSubmit: (data: ComplaintFormData) => Promise<void>
  isSubmitting: boolean
}

export function ComplaintForm({ onSubmit, isSubmitting }: ComplaintFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ComplaintFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      subject: '',
      description: '',
      complainant_type: 'beneficiaire',
      complainant_name: '',
      category: 'pedagogie',
      severity: 'moyenne',
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="subject">Objet *</Label>
        <Input id="subject" {...register('subject')} />
        {errors.subject && <p className="text-sm text-destructive">{errors.subject.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea id="description" rows={4} {...register('description')} />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="complainant_name">Nom de la personne</Label>
          <Input id="complainant_name" {...register('complainant_name')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="complainant_type">Qui se plaint ?</Label>
          <Select id="complainant_type" {...register('complainant_type')}>
            {Object.entries(COMPLAINANT_TYPES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Sujet concerné</Label>
          <Select id="category" {...register('category')}>
            {Object.entries(COMPLAINT_CATEGORIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="severity">Gravité</Label>
          <Select id="severity" {...register('severity')}>
            {Object.entries(COMPLAINT_SEVERITIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Enregistrer la réclamation
      </Button>
    </form>
  )
}
