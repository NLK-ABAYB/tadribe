import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { useEnrollmentAttendances, type AttendanceWithSlot } from '@/features/attendance/hooks/use-attendance'
import { slotHours } from '@/features/attendance/lib/attendance'
import { useEnrollment, type EnrollmentDetailed } from '@/features/enrollments/hooks/use-enrollments'
import { formatScore } from '@/features/evaluations/lib/survey'
import { CERTIFICATE_TYPES } from '@/lib/constants'
import { toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useQuizScores, useSaveCertificate } from '../hooks/use-certificates'

interface CertificateFormProps {
  enrollment: Pick<Tables<'enrollments'>, 'id' | 'session_id' | 'beneficiary_id'>
  type: keyof typeof CERTIFICATE_TYPES
  certificate?: Tables<'certificates'>
  onDone: () => void
}

/** Loads what the record already says about the training before showing the form. */
export function CertificateForm(props: CertificateFormProps) {
  const enrollment = useEnrollment(props.enrollment.id)
  const attendances = useEnrollmentAttendances(props.enrollment.id)
  const scores = useQuizScores(props.enrollment.session_id, props.enrollment.beneficiary_id)

  if (enrollment.isError || attendances.isError || scores.isError) {
    return <p className="text-sm text-destructive">Impossible de charger cette inscription.</p>
  }
  if (!enrollment.data || !attendances.data || !scores.data) {
    return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
  }
  return (
    <Fields
      {...props}
      details={enrollment.data}
      attendances={attendances.data}
      quizResult={scores.data.map((s) => `${s.evaluations.title} : ${formatScore(s.score!)}`).join('\n')}
    />
  )
}

interface FieldsProps extends CertificateFormProps {
  details: EnrollmentDetailed
  attendances: AttendanceWithSlot[]
  quizResult: string
}

function Fields({ enrollment, type, certificate, onDone, details, attendances, quizResult }: FieldsProps) {
  const { profile } = useAuthContext()
  const saveCertificate = useSaveCertificate()
  const fieldId = useId()
  const formation = details.sessions?.formations
  const attended = attendances.reduce((sum, a) => sum + (a.is_present && a.session_slots ? slotHours(a.session_slots) : 0), 0)

  const objectives = certificate
    ? [...new Set([...(certificate.objectives_achieved ?? []), ...(certificate.objectives_pending ?? []), ...(formation?.objectives ?? [])])]
    : formation?.objectives ?? []
  const [achieved, setAchieved] = useState<string[]>(certificate?.objectives_achieved ?? [])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const isAttestation = type === 'attestation'
    try {
      await saveCertificate.mutateAsync({
        ...(certificate ? { id: certificate.id } : { created_by: profile.id }),
        organization_id: profile.organization_id,
        enrollment_id: enrollment.id,
        certificate_type: type,
        title: `${CERTIFICATE_TYPES[type]} : ${formation?.title ?? 'Formation'}`,
        duration_hours: Number(values.get('hours')),
        start_date: details.sessions?.start_date ?? null,
        end_date: details.sessions?.end_date ?? null,
        issued_date: String(values.get('issued_date')),
        objectives_achieved: isAttestation ? objectives.filter((o) => achieved.includes(o)) : [],
        objectives_pending: isAttestation ? objectives.filter((o) => !achieved.includes(o)) : [],
        assessment_result: String(values.get('assessment') ?? '').trim() || null,
        sent_to_beneficiary: values.has('sent_to_beneficiary'),
        sent_to_funder: values.has('sent_to_funder'),
      })
      toast.success('Document enregistré')
      onDone()
    } catch {
      toast.error('Le document n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4 text-sm">
      <p className="font-medium">{CERTIFICATE_TYPES[type]}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-hours`}>Heures suivies *</Label>
          <Input
            id={`${fieldId}-hours`}
            name="hours"
            type="number"
            min={0}
            step={0.25}
            required
            defaultValue={certificate?.duration_hours ?? (attended || undefined)}
          />
          <p className="text-xs text-muted-foreground">
            {attended ? `${attended.toLocaleString('fr-FR')} h de présence émargée` : 'Aucune présence émargée'}
            {formation?.duration_hours != null && `, ${formation.duration_hours.toLocaleString('fr-FR')} h prévues`}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-date`}>Date du document *</Label>
          <Input
            id={`${fieldId}-date`}
            name="issued_date"
            type="date"
            required
            defaultValue={certificate?.issued_date ?? toIsoDay(new Date())}
          />
        </div>
      </div>
      {type === 'attestation' && (
        <>
          <fieldset className="space-y-2">
            <legend className="mb-2 font-medium">Objectifs atteints</legend>
            {objectives.length === 0 ? (
              <p className="text-muted-foreground">Aucun objectif sur la fiche de cette formation.</p>
            ) : (
              objectives.map((objective) => (
                <label key={objective} className="flex items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 shrink-0"
                    checked={achieved.includes(objective)}
                    onChange={(e) =>
                      setAchieved((prev) => (e.target.checked ? [...prev, objective] : prev.filter((o) => o !== objective)))
                    }
                  />
                  {objective}
                </label>
              ))
            )}
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-assessment`}>Résultat de l’évaluation des acquis</Label>
            <Textarea
              id={`${fieldId}-assessment`}
              name="assessment"
              rows={3}
              placeholder="ex : mise en situation réussie"
              defaultValue={certificate ? certificate.assessment_result ?? '' : quizResult}
            />
          </div>
        </>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="sent_to_beneficiary" className="h-4 w-4" defaultChecked={certificate?.sent_to_beneficiary ?? false} />
          Remis au stagiaire
        </label>
        {type === 'realisation' && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="sent_to_funder" className="h-4 w-4" defaultChecked={certificate?.sent_to_funder ?? false} />
            Transmis au financeur
          </label>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={saveCertificate.isPending}>Enregistrer</Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
