import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { IMPROVEMENT_STATUSES } from '@/lib/constants'
import { toIsoDay } from '@/lib/dates'
import type { ActionProposal } from '@/features/ai/hooks/use-ai'
import type { Json, Tables } from '@/types/supabase'
import { ImprovementActionForm, type ImprovementActionFormData } from '@/features/quality/components/ImprovementActionForm'
import { useCreateImprovementAction, useImprovementActions } from '@/features/quality/hooks/use-registers'
import { actionValues } from '@/features/quality/lib/registers'
import { IMPROVEMENT_STATUS_VARIANT } from '@/features/quality/lib/status-variants'
import { formatRating, TEACHING_SURVEY, weakPoints, type Question } from '../lib/survey'

interface ImprovementsCardProps {
  evaluation: Pick<Tables<'evaluations'>, 'id' | 'title' | 'organization_id' | 'eval_type'>
  questions: Question[]
  answers: Json[]
  /** Suggested by the AI from the answers. */
  proposals: ActionProposal[]
}

export function ImprovementsCard({ evaluation, questions, answers, proposals }: ImprovementsCardProps) {
  const { data: allActions } = useImprovementActions()
  const createAction = useCreateImprovementAction()
  const [draft, setDraft] = useState<Partial<ImprovementActionFormData> | null>(null)
  const weak = weakPoints(questions, answers)
  const actions = allActions?.filter((a) => a.source_type === 'evaluation' && a.source_id === evaluation.id) ?? []
  const open = proposals.filter((p) => !actions.some((a) => a.title === p.title))

  async function handleSubmit(data: ImprovementActionFormData) {
    try {
      await createAction.mutateAsync({
        ...actionValues(data, toIsoDay(new Date())),
        organization_id: evaluation.organization_id,
        source_type: 'evaluation',
        source_id: evaluation.id,
        qualiopi_indicators: [evaluation.eval_type === TEACHING_SURVEY ? 33 : 30, 32],
      })
      toast.success('Action ajoutée au plan d’amélioration')
      setDraft(null)
    } catch {
      toast.error('L’action n’a pas été créée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Points à améliorer</CardTitle>
        {!draft && (
          <Button size="sm" variant="outline" onClick={() => setDraft({ description: `Suite à l’enquête « ${evaluation.title} »` })}>
            <Plus className="mr-2 h-4 w-4" />
            Créer une action
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {draft ? (
          <ImprovementActionForm
            initial={draft}
            onSubmit={handleSubmit}
            onCancel={() => setDraft(null)}
            isSubmitting={createAction.isPending}
          />
        ) : weak.length === 0 && open.length === 0 ? (
          <p className="text-muted-foreground">Aucune question n’a une moyenne inférieure à 3,5 / 5.</p>
        ) : (
          <ul className="divide-y">
            {weak.map(({ question, rating }) => (
              <li key={question.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1">
                  {question.text} <span className="font-medium">({formatRating(rating)})</span>
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDraft({
                      description: `Note faible dans l’enquête « ${evaluation.title} » : ${question.text}`,
                      indicator_before: `${formatRating(rating)} sur ${answers.length} avis`,
                    })
                  }
                >
                  En faire une action
                </Button>
              </li>
            ))}
            {open.map((proposal) => (
              <li key={proposal.title} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1 basis-60">
                  <span className="font-medium">Proposition : {proposal.title}</span>
                  <span className="block text-muted-foreground">{proposal.description}</span>
                </span>
                <Button size="sm" variant="outline" onClick={() => setDraft(proposal)}>
                  En faire une action
                </Button>
              </li>
            ))}
          </ul>
        )}
        {actions.length > 0 && (
          <div>
            <h3 className="font-medium">Actions lancées</h3>
            <ul className="divide-y">
              {actions.map((action) => (
                <li key={action.id} className="flex items-center justify-between gap-4 py-2">
                  <Link to="/dashboard/ameliorations" className="min-w-0 text-primary hover:underline">
                    {action.title}
                  </Link>
                  {action.status && (
                    <Badge variant={IMPROVEMENT_STATUS_VARIANT[action.status]}>{IMPROVEMENT_STATUSES[action.status]}</Badge>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
