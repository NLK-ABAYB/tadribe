import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useNeedsAnalysis, useSaveNeedsAnalysis } from '../hooks/use-needs-analysis'

const QUESTIONS = [
  { name: 'context', label: 'Situation et contexte de la demande' },
  { name: 'expectations', label: 'Attentes et objectifs' },
  { name: 'current_level', label: 'Niveau et expérience' },
  { name: 'constraints', label: 'Contraintes (rythme, dates, lieu, matériel)' },
  { name: 'adaptations', label: 'Aménagements souhaités' },
  { name: 'conclusion', label: 'Réponse proposée' },
] as const

type Answers = Record<(typeof QUESTIONS)[number]['name'], string>
type NeedsFormData = Answers & { analysis_date: string }

export function NeedsAnalysisCard({ enrollmentId }: { enrollmentId: string }) {
  const { profile, role } = useAuthContext()
  const { data: analysis, isLoading, isError } = useNeedsAnalysis(enrollmentId)
  const saveAnalysis = useSaveNeedsAnalysis()
  const [editing, setEditing] = useState(false)

  async function handleSubmit(data: NeedsFormData) {
    if (!profile?.organization_id) return
    const text = (value: string) => value.trim() || null
    try {
      await saveAnalysis.mutateAsync({
        organization_id: profile.organization_id,
        enrollment_id: enrollmentId,
        created_by: analysis?.created_by ?? profile.id,
        analysis_date: data.analysis_date,
        expectations: data.expectations.trim(),
        context: text(data.context),
        current_level: text(data.current_level),
        constraints: text(data.constraints),
        adaptations: text(data.adaptations),
        conclusion: text(data.conclusion),
      })
      toast.success('Analyse des besoins enregistrée')
      setEditing(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’analyse n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Analyse des besoins (Ind. 4)</CardTitle>
        {role.isStaff && !editing && !isLoading && !isError && (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            {analysis ? 'Modifier' : 'Remplir'}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger l’analyse des besoins.</p>
        ) : editing ? (
          <NeedsForm
            analysis={analysis}
            onSubmit={handleSubmit}
            onCancel={() => setEditing(false)}
            isSubmitting={saveAnalysis.isPending}
          />
        ) : analysis ? (
          <dl className="grid gap-4 text-sm sm:grid-cols-2">
            {QUESTIONS.filter(({ name }) => analysis[name]).map(({ name, label }) => (
              <div key={name}>
                <dt className="font-medium">{label}</dt>
                <dd className="mt-1 whitespace-pre-wrap text-muted-foreground">{analysis[name]}</dd>
              </div>
            ))}
            <p className="text-xs text-muted-foreground sm:col-span-2">Réalisée le {formatDay(analysis.analysis_date)}</p>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            À remplir avant l’entrée en formation, avec le bénéficiaire ou son entreprise.
          </p>
        )}
      </CardContent>
    </Card>
  )
}

interface NeedsFormProps {
  analysis: Tables<'needs_analyses'> | null | undefined
  onSubmit: (data: NeedsFormData) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

function NeedsForm({ analysis, onSubmit, onCancel, isSubmitting }: NeedsFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<NeedsFormData>({
    defaultValues: {
      ...(Object.fromEntries(QUESTIONS.map(({ name }) => [name, analysis?.[name] ?? ''])) as Answers),
      analysis_date: analysis?.analysis_date ?? toIsoDay(new Date()),
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Lisible par votre équipe et le formateur de la session, pas par l’entreprise.
      </p>
      <div className="max-w-48 space-y-2">
        <Label htmlFor="needs-date">Date *</Label>
        <Input id="needs-date" type="date" {...register('analysis_date', { required: true })} />
        {errors.analysis_date && <p className="text-sm text-destructive">Date requise</p>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {QUESTIONS.map(({ name, label }) => (
          <div key={name} className="space-y-2">
            <Label htmlFor={`needs-${name}`}>
              {label}
              {name === 'expectations' && ' *'}
            </Label>
            <Textarea
              id={`needs-${name}`}
              {...register(name, {
                validate: (value) => name !== 'expectations' || value.trim() !== '' || 'Réponse requise',
              })}
            />
            {errors[name] && <p className="text-sm text-destructive">{errors[name]?.message}</p>}
          </div>
        ))}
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
