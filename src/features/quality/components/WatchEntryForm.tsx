import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { WATCH_CATEGORIES } from '@/lib/constants'
import { toIsoDay } from '@/lib/dates'
import type { WatchEntry } from '../hooks/use-watch'

const schema = z.object({
  title: z.string().trim().min(1, 'Titre requis'),
  category: z.enum(['legale', 'metiers', 'pedagogique', 'technologique']),
  recorded_at: z.string().min(1, 'Date requise'),
  source: z.string().trim(),
  source_url: z.string().trim().refine((url) => url === '' || /^https?:\/\/\S+$/.test(url), 'Le lien doit commencer par https://'),
  content: z.string().trim(),
  action_taken: z.string().trim(),
})

export type WatchEntryFormData = z.infer<typeof schema>

interface WatchEntryFormProps {
  /** Entry to edit, or values to start from. */
  entry?: Partial<WatchEntry>
  onSubmit: (data: WatchEntryFormData) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

export function WatchEntryForm({ entry, onSubmit, onCancel, isSubmitting }: WatchEntryFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<WatchEntryFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: entry?.title ?? '',
      category: entry?.category ?? 'legale',
      recorded_at: entry?.recorded_at ?? toIsoDay(new Date()),
      source: entry?.source ?? '',
      source_url: entry?.source_url ?? '',
      content: entry?.content ?? '',
      action_taken: entry?.action_taken ?? '',
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="watch-title">Ce que vous avez appris *</Label>
        <Input id="watch-title" {...register('title')} />
        {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="watch-category">Type de veille</Label>
          <Select id="watch-category" {...register('category')}>
            {Object.entries(WATCH_CATEGORIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="watch-date">Date *</Label>
          <Input id="watch-date" type="date" {...register('recorded_at')} />
          {errors.recorded_at && <p className="text-sm text-destructive">{errors.recorded_at.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="watch-source">Source</Label>
          <Input id="watch-source" placeholder="Centre Inffo, OPCO, salon…" {...register('source')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="watch-url">Lien</Label>
          <Input id="watch-url" placeholder="https://" {...register('source_url')} />
          {errors.source_url && <p className="text-sm text-destructive">{errors.source_url.message}</p>}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="watch-content">Résumé</Label>
        <Textarea id="watch-content" {...register('content')} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="watch-action">Ce que cela change pour vous</Label>
        <Textarea
          id="watch-action"
          placeholder="Programme mis à jour, équipe informée…"
          {...register('action_taken')}
        />
        <p className="text-xs text-muted-foreground">
          L’auditeur vérifie que la veille est exploitée, pas seulement collectée.
        </p>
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
