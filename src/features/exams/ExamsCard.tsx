import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { EXAM_RESULTS, examStep, STEP_LABELS, type Exam } from './exams'
import { useExams, useSaveExam } from './use-exams'

/** Examens d'une inscription. Dans l'espace apprenant, la carte n'apparaît que s'il y en a. */
export function ExamsCard({ enrollmentId }: { enrollmentId: string }) {
  const { profile, role } = useAuthContext()
  const { data: exams, isLoading, isError } = useExams(enrollmentId)
  const saveExam = useSaveExam()
  const [editing, setEditing] = useState<string | null>(null)
  const today = toIsoDay(new Date())

  const inPortal = !role.isStaff && !role.isFormateur
  if (inPortal && !exams?.length) return null

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    const title = text('title')
    if (!title) {
      toast.error('Donnez un nom à l’examen')
      return
    }
    try {
      await saveExam.mutateAsync({
        ...(id && { id }),
        organization_id: profile.organization_id,
        enrollment_id: enrollmentId,
        title,
        exam_date: String(values.get('exam_date')),
        registration_deadline: text('registration_deadline'),
        registered_on: text('registered_on'),
        place: text('place'),
        instructions: text('instructions'),
        result: text('result'),
      })
      toast.success('Examen enregistré')
      setEditing(null)
    } catch {
      toast.error('L’examen n’a pas été enregistré')
    }
  }

  const form = (exam?: Exam) => (
    <ExamForm
      exam={exam}
      isSubmitting={saveExam.isPending}
      onSubmit={(event) => handleSubmit(event, exam?.id)}
      onCancel={() => setEditing(null)}
    />
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Examens{!inPortal && ' (Ind. 16)'}</CardTitle>
        {role.isStaff && !editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter un examen
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {editing === 'new' && form()}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les examens.</p>
        ) : exams?.length ? (
          <ul className="divide-y text-sm">
            {exams.map((exam) => {
              if (editing === exam.id) return <li key={exam.id} className="py-3">{form(exam)}</li>
              const step = examStep(exam, today)
              return (
                <li key={exam.id} className="space-y-1 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{exam.title}</span>
                    <span className="text-muted-foreground">{formatDay(exam.exam_date)}</span>
                    <ExamBadge exam={exam} today={today} />
                    {role.isStaff && !editing && (
                      <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setEditing(exam.id)}>
                        Modifier
                      </Button>
                    )}
                  </div>
                  {exam.place && <p className="text-muted-foreground">{exam.place}</p>}
                  {exam.instructions && <p className="whitespace-pre-wrap text-muted-foreground">{exam.instructions}</p>}
                  {!inPortal && (step === 'inscrire' || step === 'en_retard') && exam.registration_deadline && (
                    <p className="text-xs text-muted-foreground">
                      Inscription avant le {formatDay(exam.registration_deadline)}
                    </p>
                  )}
                  {!inPortal && exam.registered_on && (
                    <p className="text-xs text-muted-foreground">Inscription faite le {formatDay(exam.registered_on)}</p>
                  )}
                </li>
              )
            })}
          </ul>
        ) : (
          editing !== 'new' && (
            <p className="text-sm text-muted-foreground">
              Aucun examen prévu. Une alerte vous prévient 14 jours avant la date limite d’inscription.
            </p>
          )
        )}
      </CardContent>
    </Card>
  )
}

export function ExamBadge({ exam, today }: { exam: Exam; today: string }) {
  const step = examStep(exam, today)
  const variant = {
    inscrire: 'warning',
    en_retard: 'destructive',
    inscrit: 'success',
    resultat: 'warning',
    termine: exam.result === 'obtenu' ? 'success' : 'secondary',
  } as const
  return (
    <Badge variant={variant[step]}>
      {step === 'termine' ? EXAM_RESULTS[exam.result as keyof typeof EXAM_RESULTS] : STEP_LABELS[step]}
    </Badge>
  )
}

interface ExamFormProps {
  exam?: Exam
  isSubmitting: boolean
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

function ExamForm({ exam, isSubmitting, onSubmit, onCancel }: ExamFormProps) {
  const [date, setDate] = useState(exam?.exam_date ?? '')
  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="exam-title">Examen ou épreuve *</Label>
          <Input id="exam-title" name="title" required defaultValue={exam?.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-date">Date *</Label>
          <Input id="exam-date" name="exam_date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-deadline">Date limite d’inscription</Label>
          <Input
            id="exam-deadline"
            name="registration_deadline"
            type="date"
            max={date || undefined}
            defaultValue={exam?.registration_deadline ?? ''}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-registered">Inscription faite le</Label>
          <Input id="exam-registered" name="registered_on" type="date" defaultValue={exam?.registered_on ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-place">Lieu</Label>
          <Input id="exam-place" name="place" defaultValue={exam?.place ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-result">Résultat</Label>
          <Select id="exam-result" name="result" defaultValue={exam?.result ?? ''}>
            <option value="">Pas encore connu</option>
            {Object.entries(EXAM_RESULTS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="exam-instructions">Consignes pour le candidat</Label>
          <Textarea
            id="exam-instructions"
            name="instructions"
            placeholder="Heure, pièce d’identité, matériel"
            defaultValue={exam?.instructions ?? ''}
          />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Le candidat voit l’examen, les consignes et le résultat dans son espace. Notez les aménagements liés à un handicap
        dans « Adaptations ».
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
