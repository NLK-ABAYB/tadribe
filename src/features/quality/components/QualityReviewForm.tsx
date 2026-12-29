import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toIsoDay } from '@/lib/dates'
import { readLines } from '@/lib/lines'
import type { Tables } from '@/types/supabase'
import type { QualityReview } from '../hooks/use-quality-reviews'

const schema = z.object({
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
    formState: { errors },
  } = useForm<QualityReviewFormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: review?.title ?? 'Revue qualité',
      review_date: review?.review_date ?? toIsoDay(new Date()),
      participants: review?.participants ?? [],
      summary: review?.summary ?? '',
      findings: readLines(review?.findings ?? null).join('\n'),
      decisions: readLines(review?.decisions ?? null).join('\n'),
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
      <div className="space-y-2">
        <Label htmlFor="review-summary">Compte rendu</Label>
        <Textarea id="review-summary" {...register('summary')} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="review-findings">Constats</Label>
          <Textarea id="review-findings" rows={5} placeholder="Un constat par ligne" {...register('findings')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="review-decisions">Décisions</Label>
          <Textarea id="review-decisions" rows={5} placeholder="Une décision par ligne" {...register('decisions')} />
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
