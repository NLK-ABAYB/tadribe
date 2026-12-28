import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { IMPROVEMENT_PRIORITIES, IMPROVEMENT_STATUSES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useAuthContext } from '@/features/auth/auth-context'
import { ImprovementActionForm, type ImprovementActionFormData } from '../components/ImprovementActionForm'
import {
  useCreateImprovementAction,
  useImprovementActions,
  useUpdateImprovementAction,
  type ImprovementAction,
} from '../hooks/use-registers'
import { isOverdue } from '../lib/registers'
import { IMPROVEMENT_STATUS_VARIANT } from '../lib/status-variants'

export function ImprovementActionsPage() {
  const { profile } = useAuthContext()
  const { data: actions, isLoading, isError } = useImprovementActions()
  const createAction = useCreateImprovementAction()
  const updateAction = useUpdateImprovementAction()
  const [editing, setEditing] = useState<string | null>(null)
  const today = toIsoDay(new Date())

  async function handleSubmit(data: ImprovementActionFormData, action?: ImprovementAction) {
    if (!profile?.organization_id) return
    const values = {
      title: data.title,
      description: data.description || null,
      status: data.status,
      priority: data.priority,
      due_date: data.due_date || null,
      assigned_to: data.assigned_to || null,
      indicator_before: data.indicator_before || null,
      indicator_after: data.indicator_after || null,
      completed_at: data.status === 'realise' ? (action?.completed_at ?? today) : null,
    }
    try {
      if (action) {
        await updateAction.mutateAsync({ id: action.id, ...values })
      } else {
        await createAction.mutateAsync({
          ...values,
          organization_id: profile.organization_id,
          source_type: 'interne',
          qualiopi_indicators: [32],
        })
      }
      toast.success('Action enregistrée')
      setEditing(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’action n’a pas été enregistrée')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Actions d’amélioration' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Actions d’amélioration</h1>
          <p className="text-muted-foreground">Le plan d’actions demandé par l’indicateur 32 de Qualiopi</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="mr-2 h-4 w-4" />
          Nouvelle action
        </Button>
      </div>

      {editing === 'new' && (
        <Card>
          <CardContent className="pt-6">
            <ImprovementActionForm
              onSubmit={(data) => handleSubmit(data)}
              onCancel={() => setEditing(null)}
              isSubmitting={createAction.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les actions.</p>
      ) : !actions?.length ? (
        editing !== 'new' && (
          <div className="flex flex-col items-center py-12 text-center">
            <TrendingUp className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Aucune action</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Une réclamation, un avis mitigé ou une idée d’équipe peuvent lancer la première
            </p>
          </div>
        )
      ) : (
        <ul className="space-y-3">
          {actions.map((action) => (
            <li key={action.id}>
              <Card>
                <CardContent className="pt-6">
                  {editing === action.id ? (
                    <ImprovementActionForm
                      action={action}
                      onSubmit={(data) => handleSubmit(data, action)}
                      onCancel={() => setEditing(null)}
                      isSubmitting={updateAction.isPending}
                    />
                  ) : (
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-medium">{action.title}</p>
                        {action.description && (
                          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{action.description}</p>
                        )}
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>{action.reference}</span>
                          {action.priority && (
                            <span>
                              Priorité {IMPROVEMENT_PRIORITIES[action.priority as keyof typeof IMPROVEMENT_PRIORITIES].toLowerCase()}
                            </span>
                          )}
                          {action.due_date && (
                            <span className={isOverdue(action, today) ? 'font-medium text-destructive' : undefined}>
                              {isOverdue(action, today) ? 'En retard depuis le' : 'Pour le'} {formatDay(action.due_date)}
                            </span>
                          )}
                          {action.source_type === 'reclamation' && action.source_id && (
                            <Link
                              to={`/dashboard/reclamations/${action.source_id}`}
                              className="text-primary hover:underline"
                            >
                              Réclamation d’origine
                            </Link>
                          )}
                        </div>
                        {(action.indicator_before || action.indicator_after) && (
                          <p className="text-sm">
                            Avant : {action.indicator_before ?? '—'}. Après : {action.indicator_after ?? '—'}.
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {action.status && (
                          <Badge variant={IMPROVEMENT_STATUS_VARIANT[action.status]}>
                            {IMPROVEMENT_STATUSES[action.status]}
                          </Badge>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setEditing(action.id)}>
                          Modifier
                        </Button>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
