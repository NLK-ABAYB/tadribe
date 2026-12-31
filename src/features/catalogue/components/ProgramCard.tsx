import { useState } from 'react'
import { ArrowDown, ArrowUp, Download, Loader2, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useFieldArray, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { useFormationProgramDraft } from '@/features/ai/hooks/use-ai'
import { readOrgSettings, toPDFOrgInfo } from '@/features/shared/pdf/org-info'
import { ACTION_CATEGORIES, FORMATION_MODALITIES } from '@/lib/constants'
import { downloadBlob } from '@/lib/download'
import { formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useFormationVersions } from '../hooks/use-formation-versions'
import { useUpdateFormation } from '../hooks/use-formations'
import { formatHours, programHours, readProgram, type ProgramModule } from '../lib/program'

type Formation = Tables<'formations'>

export function ProgramCard({ formation }: { formation: Formation }) {
  const { organization, role } = useAuthContext()
  const updateFormation = useUpdateFormation()
  const { data: versions } = useFormationVersions(formation.id)
  const [editing, setEditing] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const modules = readProgram(formation.program_content)
  const hours = programHours(modules)
  const expected = formation.duration_hours

  async function handleSave(next: ProgramModule[]) {
    try {
      await updateFormation.mutateAsync({ id: formation.id, program_content: next.map((module) => ({ ...module })) })
      toast.success('Programme enregistré')
      setEditing(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le programme n’a pas été enregistré')
    }
  }

  async function handleDownload() {
    if (!organization) return
    setDownloading(true)
    try {
      const [{ pdf }, { ProgrammePDF }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../templates/ProgrammePDF'),
      ])
      const blob = await pdf(
        <ProgrammePDF
          organization={toPDFOrgInfo(organization)}
          formation={formation}
          modules={modules}
          legalMentions={readOrgSettings(organization.settings).legal_mentions}
        />,
      ).toBlob()
      downloadBlob(blob, `programme-${formation.code || formation.title}.pdf`)
    } catch {
      toast.error('Le PDF n’a pas pu être créé')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-3 space-y-0 sm:flex-row sm:items-center">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          Programme détaillé (Ind. 6)
          <Badge variant="outline">Version {formation.version ?? 1}</Badge>
        </CardTitle>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={handleDownload} disabled={downloading}>
              {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              PDF
            </Button>
            {role.isStaff && (
              <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                <Pencil className="mr-2 h-4 w-4" />
                {modules.length ? 'Modifier' : 'Rédiger'}
              </Button>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {editing ? (
          <ProgramForm
            formation={formation}
            modules={modules}
            onSubmit={handleSave}
            onCancel={() => setEditing(false)}
            isSubmitting={updateFormation.isPending}
          />
        ) : modules.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun module. Découpez la formation en modules avec leur durée.</p>
        ) : (
          <>
            <ol className="space-y-4">
              {modules.map((module, index) => (
                <li key={index} className="text-sm">
                  <div className="flex justify-between gap-4 font-medium">
                    <span>
                      {index + 1}. {module.title}
                    </span>
                    {module.duration_hours !== null && (
                      <span className="shrink-0">{formatHours(module.duration_hours)}</span>
                    )}
                  </div>
                  {module.content && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{module.content}</p>}
                </li>
              ))}
            </ol>
            <p className="border-t pt-3 text-sm">
              Total des modules : <strong>{formatHours(hours)}</strong>
              {!!expected && hours !== expected && (
                <span className="text-destructive"> (la fiche annonce {formatHours(expected)})</span>
              )}
            </p>
          </>
        )}
        {!editing && !!versions?.length && (
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">Versions précédentes ({versions.length})</summary>
            <ul className="mt-3 space-y-3">
              {versions.map((version) => (
                <li key={version.id}>
                  <p className="font-medium">
                    Version {version.version_number}, remplacée le {formatDay(version.created_at)}
                  </p>
                  <ul className="mt-1 list-inside list-disc text-muted-foreground">
                    {readProgram(version.program_content).map((module, index) => (
                      <li key={index}>
                        {module.title}
                        {module.duration_hours !== null && `, ${formatHours(module.duration_hours)}`}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  )
}

interface ProgramFormProps {
  formation: Formation
  modules: ProgramModule[]
  onSubmit: (modules: ProgramModule[]) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

interface ProgramFormData {
  modules: { title: string; hours: string; content: string }[]
}

const EMPTY_MODULE = { title: '', hours: '', content: '' }

function ProgramForm({ formation, modules, onSubmit, onCancel, isSubmitting }: ProgramFormProps) {
  const {
    control,
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ProgramFormData>({
    defaultValues: {
      modules: modules.length
        ? modules.map(({ title, duration_hours, content }) => ({
            title,
            hours: duration_hours?.toString() ?? '',
            content,
          }))
        : [EMPTY_MODULE],
    },
  })
  const { fields, append, remove, move, replace } = useFieldArray({ control, name: 'modules' })
  const draft = useFormationProgramDraft()

  async function handleDraft() {
    if (!formation.duration_hours) return void toast.error('Indiquez d’abord la durée en heures sur la fiche')
    const started = getValues('modules').some(({ title, content }) => title.trim() || content.trim())
    if (started && !confirm('Remplacer les modules saisis par la proposition ?')) return
    try {
      const { modules: proposed } = await draft.mutateAsync({
        title: formation.title,
        category: ACTION_CATEGORIES[formation.category],
        modality: FORMATION_MODALITIES[formation.modality as keyof typeof FORMATION_MODALITIES],
        duration_hours: formation.duration_hours,
        duration_days: formation.duration_days,
        target_audience: formation.target_audience,
        prerequisites: formation.prerequisites,
        objectives: formation.objectives?.join('\n'),
      })
      replace(proposed.map(({ title, duration_hours, content }) => ({ title, hours: String(duration_hours), content })))
      toast.success('Modules proposés. Relisez-les avant d’enregistrer.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La proposition n’a pas pu être rédigée')
    }
  }

  const submit = handleSubmit((data) =>
    onSubmit(
      data.modules.map(({ title, hours, content }) => ({
        title: title.trim(),
        duration_hours: hours === '' ? null : Number(hours),
        content: content.trim(),
      })),
    ),
  )

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="flex flex-col gap-3 rounded-lg border bg-accent/40 p-4 sm:flex-row sm:items-center">
        <Button type="button" variant="outline" onClick={handleDraft} disabled={draft.isPending} className="shrink-0">
          {draft.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
          {draft.isPending ? 'Rédaction en cours…' : 'Proposer les modules'}
        </Button>
        <p className="text-xs text-muted-foreground">
          L’IA s’appuie sur le titre, la durée et les objectifs de la fiche. Vous relisez et corrigez avant
          d’enregistrer.
        </p>
      </div>
      {fields.map((field, index) => (
        <fieldset key={field.id} className="space-y-3 rounded-lg border p-4">
          <legend className="px-1 text-sm font-medium">Module {index + 1}</legend>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="space-y-2 sm:col-span-3">
              <Label htmlFor={`${field.id}-title`}>Titre *</Label>
              <Input
                id={`${field.id}-title`}
                {...register(`modules.${index}.title`, { validate: (v) => v.trim() !== '' || 'Titre requis' })}
              />
              {errors.modules?.[index]?.title && (
                <p className="text-sm text-destructive">{errors.modules[index].title.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${field.id}-hours`}>Heures</Label>
              <Input
                id={`${field.id}-hours`}
                type="number"
                min={0}
                step={0.25}
                {...register(`modules.${index}.hours`)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${field.id}-content`}>Contenu</Label>
            <Textarea id={`${field.id}-content`} rows={4} {...register(`modules.${index}.content`)} />
          </div>
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === 0}
              onClick={() => move(index, index - 1)}
              aria-label={`Monter le module ${index + 1}`}
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={index === fields.length - 1}
              onClick={() => move(index, index + 1)}
              aria-label={`Descendre le module ${index + 1}`}
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(index)}
              aria-label={`Retirer le module ${index + 1}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </fieldset>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => append(EMPTY_MODULE)}>
        <Plus className="mr-2 h-4 w-4" />
        Ajouter un module
      </Button>
      <div className="flex flex-wrap gap-2 border-t pt-4">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer le programme
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
