import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { EVAL_TYPES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import type { EvalType } from '@/lib/types/database'
import { useSessions } from '@/features/sessions/hooks/use-sessions'

export interface EvaluationFormData {
  title: string
  eval_type: EvalType
  session_id: string
}

interface EvaluationFormProps {
  onSubmit: (data: EvaluationFormData) => Promise<void>
  isSubmitting: boolean
}

export function EvaluationForm({ onSubmit, isSubmitting }: EvaluationFormProps) {
  const { data: sessions } = useSessions()
  const [title, setTitle] = useState('')
  const [evalType, setEvalType] = useState<EvalType>('satisfaction_chaud')
  const [sessionId, setSessionId] = useState('')

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ title: title.trim(), eval_type: evalType, session_id: sessionId })
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="eval-title">Titre *</Label>
          <Input id="eval-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="eval-type">Type</Label>
          <Select id="eval-type" value={evalType} onChange={(e) => setEvalType(e.target.value as EvalType)}>
            {Object.entries(EVAL_TYPES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="eval-session">Session *</Label>
          <Select id="eval-session" value={sessionId} onChange={(e) => setSessionId(e.target.value)}>
            <option value="">Sélectionner...</option>
            {sessions?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.formations?.title ?? s.code ?? 'Session'} ({formatDay(s.start_date)})
              </option>
            ))}
          </Select>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Les questionnaires de satisfaction sont préremplis. Quand vous terminez une session, ceux des stagiaires,
        des entreprises et des financeurs concernés sont créés automatiquement. En apprentissage, une évaluation des
        enseignements s’y ajoute ; créez-en une aussi en cours d’année pour corriger les cours à temps.
      </p>
      <Button type="submit" disabled={!title.trim() || !sessionId || isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Créer
      </Button>
    </form>
  )
}
