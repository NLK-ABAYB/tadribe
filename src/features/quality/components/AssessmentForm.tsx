import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { toIsoDay } from '@/lib/dates'
import { canBeExcluded, type AssessedStatus, type Indicator } from '../lib/scoring'
import { useSaveQualiopiAssessment } from '../hooks/use-qualiopi-assessments'

export function AssessmentForm({ indicator }: { indicator: Indicator }) {
  const { profile } = useAuthContext()
  const save = useSaveQualiopiAssessment()
  const [status, setStatus] = useState<AssessedStatus | ''>((indicator.assessment?.status ?? '') as AssessedStatus | '')
  const [evidence, setEvidence] = useState(indicator.assessment?.evidence ?? '')

  const needsEvidence = status === 'conforme' || status === 'non_applicable'
  const incomplete = needsEvidence && !evidence.trim()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!profile?.organization_id || incomplete) return
    try {
      await save.mutateAsync({
        organization_id: profile.organization_id,
        indicator_number: indicator.id,
        status: status || null,
        evidence: evidence.trim() || null,
        assessed_at: toIsoDay(new Date()),
        assessed_by: profile.id,
      })
      toast.success(`Indicateur ${indicator.id} enregistré`)
    } catch {
      toast.error('L’enregistrement a échoué. Réessayez.')
    }
  }

  const statusId = `assessment-status-${indicator.id}`
  const evidenceId = `assessment-evidence-${indicator.id}`

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border bg-card p-4">
      <div className="space-y-2">
        <Label htmlFor={statusId}>Votre évaluation</Label>
        <Select id={statusId} value={status} onChange={(e) => setStatus(e.target.value as AssessedStatus | '')}>
          <option value="">Laisser Tadribe évaluer</option>
          <option value="conforme">Conforme</option>
          <option value="partiel">Partiel</option>
          <option value="non_conforme">Non conforme</option>
          {canBeExcluded(indicator) && <option value="non_applicable">Non concerné</option>}
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor={evidenceId}>
          {status === 'non_applicable' ? 'Pourquoi' : 'Preuves à montrer à l’auditeur'}
          {needsEvidence && ' *'}
        </Label>
        <Textarea
          id={evidenceId}
          rows={3}
          value={evidence}
          placeholder={status === 'non_applicable' ? 'Aucune formation avec stage…' : 'Nom du document, où il est rangé, date…'}
          onChange={(e) => setEvidence(e.target.value)}
        />
        {incomplete && <p className="text-xs text-muted-foreground">Une justification est nécessaire pour ce choix.</p>}
      </div>
      <Button type="submit" size="sm" disabled={save.isPending || incomplete}>
        {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Enregistrer
      </Button>
    </form>
  )
}
