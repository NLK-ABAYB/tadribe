import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { IMPROVEMENT_PRIORITIES, IMPROVEMENT_STATUSES } from '@/lib/constants'
import type { ImprovementAction } from '../hooks/use-registers'
import { StaffSelect } from './StaffSelect'

const schema = z.object({
  title: z.string().trim().min(1, 'Titre requis'),
  description: z.string(),
  status: z.enum(['planifie', 'en_cours', 'realise', 'abandonne']),
  priority: z.enum(['basse', 'normale', 'haute', 'urgente']),
  due_date: z.string(),
  assigned_to: z.string(),
  indicator_before: z.string(),
  indicator_after: z.string(),
})

export type ImprovementActionFormData = z.infer<typeof schema>

interface ImprovementActionFormProps {
  action?: ImprovementAction
  /** Prefills a new action. */
  initial?: Partial<ImprovementActionFormData>
  onSubmit: (data: ImprovementActionFormData) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

export function ImprovementActionForm({ action, initial, onSubmit, onCancel, isSubmitting }: ImprovementActionFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ImprovementActionFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: action?.title ?? initial?.title ?? '',
      description: action?.description ?? initial?.description ?? '',
      status: action?.status ?? 'planifie',
      priority: (action?.priority as ImprovementActionFormData['priority'] | null) ?? 'normale',
      due_date: action?.due_date ?? '',
      assigned_to: action?.assigned_to ?? '',
      indicator_before: action?.indicator_before ?? initial?.indicator_before ?? '',
      indicator_after: action?.indicator_after ?? '',
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Action à mener *</Label>
        <Input id="title" {...register('title')} />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="action-description">Pourquoi et comment</Label>
        <Textarea id="action-description" {...register('description')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="action-assigned">Responsable</Label>
          <StaffSelect id="action-assigned" {...register('assigned_to')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="due_date">Échéance</Label>
          <Input id="due_date" type="date" {...register('due_date')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="priority">Priorité</Label>
          <Select id="priority" {...register('priority')}>
            {Object.entries(IMPROVEMENT_PRIORITIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="action-status">Statut</Label>
          <Select id="action-status" {...register('status')}>
            {Object.entries(IMPROVEMENT_STATUSES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="indicator_before">Mesure avant l’action</Label>
          <Input id="indicator_before" placeholder="Satisfaction à 72 %" {...register('indicator_before')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="indicator_after">Mesure après l’action</Label>
          <Input id="indicator_after" placeholder="Satisfaction à 90 %" {...register('indicator_after')} />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
