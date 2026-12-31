import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DraftButton } from '@/features/ai/components/DraftButton'
import { useReviewDraft } from '@/features/ai/hooks/use-ai'
import { toIsoDay } from '@/lib/dates'
import { readLines } from '@/lib/lines'
import type { Tables } from '@/types/supabase'
import { REPRESENTED, type QualityReview } from '../hooks/use-quality-reviews'

const schema = z.object({
  kind: z.enum(['qualite', 'conseil']),
  external_participants: z.string(),
  represented: z.array(z.string()),
  title: z.string().trim().min(1, 'Titre requis'),
  review_date: z.string().min(1, 'Date requise'),
  participants: z.array(z.string()),
  summary: z.string().trim(),
  findings: z.string(),
  decisions: z.string(),
})

export type QualityReviewFormData = z.infer<typeof schema>

interface QualityReviewFormProps {
  review?: QualityReview
  members: Tables<'profiles'>[]
  onSubmit: (data: QualityReviewFormData) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

export function QualityReviewForm({ review, members, onSubmit, onCancel, isSubmitting }: QualityReviewFormProps) {
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    control,
    formState: { errors },
  } = useForm<QualityReviewFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      kind: review?.kind === 'conseil' ? 'conseil' : 'qualite',
      external_participants: (review?.external_participants ?? []).join('\n'),
      represented: review?.represented ?? [],
      title: review?.title ?? 'Revue qualité',
      review_date: review?.review_date ?? toIsoDay(new Date()),
      participants: review?.participants ?? [],
      summary: review?.summary ?? '',
      findings: readLines(review?.findings ?? null).join('\n'),
      decisions: readLines(review?.decisions ?? null).join('\n'),
    },
  })

  const draft = useReviewDraft()
  const isCouncil = useWatch({ control, name: 'kind' }) === 'conseil'

  function handleKind(kind: string) {
    const titles = { qualite: 'Revue qualité', conseil: 'Conseil de perfectionnement' }
    if (Object.values(titles).includes(getValues('title'))) setValue('title', titles[kind as keyof typeof titles])
  }

  async function handleDraft() {
    try {
      const proposal = await draft.mutateAsync()
      const texts = {
        summary: proposal.summary,
        findings: proposal.findings.join('\n'),
        decisions: proposal.decisions.join('\n'),
      }
      const empty = (['summary', 'findings', 'decisions'] as const).filter((field) => !getValues(field).trim())
      for (const field of empty) setValue(field, texts[field], { shouldDirty: true })
      if (empty.length) toast.success('Proposition ajoutée dans les champs vides. Relisez-la en équipe.')
      else toast.error('Tous les champs sont déjà remplis. Videz ceux à réécrire.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La proposition n’a pas pu être rédigée')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2 sm:max-w-sm">
        <Label htmlFor="review-kind">Type de réunion</Label>
        <Select id="review-kind" {...register('kind', { onChange: (event) => handleKind(event.target.value) })}>
          <option value="qualite">Revue qualité</option>
          <option value="conseil">Conseil de perfectionnement (CFA)</option>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="review-title">Titre *</Label>
          <Input id="review-title" {...register('title')} />
          {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-date">Date *</Label>
          <Input id="review-date" type="date" {...register('review_date')} />
          {errors.review_date && <p className="text-sm text-destructive">{errors.review_date.message}</p>}
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Participants</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {members.map((member) => (
            <label key={member.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" value={member.id} className="h-4 w-4 accent-primary" {...register('participants')} />
              {member.first_name} {member.last_name}
            </label>
          ))}
        </div>
      </fieldset>
      {isCouncil && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="review-external">Autres membres du conseil</Label>
            <Textarea
              id="review-external"
              placeholder="Une personne par ligne, avec sa fonction"
              {...register('external_participants')}
            />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Étaient représentés</legend>
            {Object.entries(REPRESENTED).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input type="checkbox" value={value} className="h-4 w-4 accent-primary" {...register('represented')} />
                {label}
              </label>
            ))}
          </fieldset>
        </div>
      )}
      <div className="flex flex-col gap-3 rounded-lg border bg-accent/40 p-4 sm:flex-row sm:items-center">
        <DraftButton label="Préparer avec l’IA" pending={draft.isPending} onClick={handleDraft} />
        <p className="text-xs text-muted-foreground">
          À partir des douze derniers mois : enquêtes, réclamations, inscriptions et actions d’amélioration. Seuls les
          champs vides sont remplis.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="review-summary">Compte rendu</Label>
        <Textarea id="review-summary" rows={5} {...register('summary')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="review-findings">Constats</Label>
          <Textarea id="review-findings" rows={8} placeholder="Un constat par ligne" {...register('findings')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-decisions">Décisions</Label>
          <Textarea id="review-decisions" rows={8} placeholder="Une décision par ligne" {...register('decisions')} />
        </div>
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
