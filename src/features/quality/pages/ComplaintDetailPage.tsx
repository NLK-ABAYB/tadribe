import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  COMPLAINANT_TYPES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_SEVERITIES,
  COMPLAINT_STATUSES,
} from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import type { Enums } from '@/types/supabase'
import { ComplaintHelp } from '../components/ComplaintHelp'
import { StaffSelect } from '../components/StaffSelect'
import {
  useComplaint,
  useCreateImprovementAction,
  useImprovementActions,
  useUpdateComplaint,
  type Complaint,
} from '../hooks/use-registers'
import { complaintStatusPatch } from '../lib/registers'
import { COMPLAINT_STATUS_VARIANT } from '../lib/status-variants'

const NEXT_STEP: Partial<Record<Enums<'complaint_status'>, { status: Enums<'complaint_status'>; label: string }>> = {
  ouvert: { status: 'en_cours', label: 'Prendre en charge' },
  en_cours: { status: 'resolu', label: 'Marquer comme résolue' },
  resolu: { status: 'clos', label: 'Clore' },
}

const addBlock = (current: string, block: string) => [current.trim(), block].filter(Boolean).join('\n')

export function ComplaintDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: complaint, isLoading } = useComplaint(id)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!complaint) {
    return <p className="py-12 text-center text-muted-foreground">Réclamation introuvable</p>
  }
  return <ComplaintDetail key={complaint.id} complaint={complaint} />
}

function ComplaintDetail({ complaint }: { complaint: Complaint }) {
  const updateComplaint = useUpdateComplaint()
  const createAction = useCreateImprovementAction()
  const { data: actions } = useImprovementActions()
  const [rootCause, setRootCause] = useState(complaint.root_cause ?? '')
  const [resolution, setResolution] = useState(complaint.resolution ?? '')

  const status = complaint.status ?? 'ouvert'
  const next = NEXT_STEP[status]
  const linkedAction = actions?.find((a) => a.id === complaint.improvement_action_id)
  const busy = updateComplaint.isPending || createAction.isPending

  async function save(updates: Omit<Parameters<typeof updateComplaint.mutateAsync>[0], 'id'>, message: string) {
    try {
      await updateComplaint.mutateAsync({ id: complaint.id, ...updates })
      toast.success(message)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La modification n’a pas été enregistrée')
    }
  }

  function changeStatus(target: Enums<'complaint_status'>) {
    if (target === 'resolu' && !resolution.trim()) {
      toast.error('Indiquez d’abord la réponse apportée')
      return
    }
    save(
      {
        ...complaintStatusPatch(complaint, target, new Date().toISOString()),
        root_cause: rootCause.trim() || null,
        resolution: resolution.trim() || null,
      },
      `Réclamation : ${COMPLAINT_STATUSES[target].toLowerCase()}`,
    )
  }

  async function handleCreateAction() {
    try {
      const action = await createAction.mutateAsync({
        organization_id: complaint.organization_id,
        title: `Suite à ${complaint.reference} : ${complaint.subject}`,
        description: rootCause.trim() || null,
        source_type: 'reclamation',
        source_id: complaint.id,
        priority: 'normale',
        qualiopi_indicators: [31, 32],
      })
      await updateComplaint.mutateAsync({ id: complaint.id, improvement_action_id: action.id })
      toast.success(`Action ${action.reference} créée`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’action n’a pas été créée')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[{ label: 'Réclamations', href: '/dashboard/reclamations' }, { label: complaint.reference }]}
      />
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-3xl font-semibold tracking-tight">{complaint.subject}</h1>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Badge variant={COMPLAINT_STATUS_VARIANT[status]}>{COMPLAINT_STATUSES[status]}</Badge>
            {complaint.reference}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {(status === 'resolu' || status === 'clos') && (
            <Button variant="outline" disabled={busy} onClick={() => changeStatus('en_cours')}>
              Rouvrir
            </Button>
          )}
          {next && (
            <Button disabled={busy} onClick={() => changeStatus(next.status)}>
              {next.label}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Faits rapportés</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm">{complaint.description}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Traitement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {status !== 'clos' && (
                <ComplaintHelp
                  complaintId={complaint.id}
                  onCause={(cause) => setRootCause((current) => addBlock(current, cause))}
                  onResponse={(response) => setResolution((current) => addBlock(current, response))}
                />
              )}
              <div className="space-y-2">
                <Label htmlFor="root_cause">Cause identifiée</Label>
                <Textarea id="root_cause" value={rootCause} onChange={(e) => setRootCause(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="resolution">Réponse apportée</Label>
                <Textarea id="resolution" rows={resolution.length > 200 ? 8 : 3} value={resolution} onChange={(e) => setResolution(e.target.value)} />
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() =>
                  save(
                    { root_cause: rootCause.trim() || null, resolution: resolution.trim() || null },
                    'Traitement enregistré',
                  )
                }
              >
                Enregistrer
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Suivi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-2">
                <Label htmlFor="assigned_to">Responsable</Label>
                <StaffSelect
                  id="assigned_to"
                  value={complaint.assigned_to ?? ''}
                  disabled={busy}
                  onChange={(e) => save({ assigned_to: e.target.value || null }, 'Responsable mis à jour')}
                />
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                <dt className="text-muted-foreground">Signalée par</dt>
                <dd>
                  {complaint.complainant_name ??
                    COMPLAINANT_TYPES[complaint.complainant_type as keyof typeof COMPLAINANT_TYPES] ??
                    '—'}
                </dd>
                <dt className="text-muted-foreground">Sujet</dt>
                <dd>{COMPLAINT_CATEGORIES[complaint.category as keyof typeof COMPLAINT_CATEGORIES] ?? '—'}</dd>
                <dt className="text-muted-foreground">Gravité</dt>
                <dd>{complaint.severity ? COMPLAINT_SEVERITIES[complaint.severity] : '—'}</dd>
                <dt className="text-muted-foreground">Reçue le</dt>
                <dd>{formatDay(complaint.created_at)}</dd>
                <dt className="text-muted-foreground">Prise en charge</dt>
                <dd>{formatDay(complaint.acknowledged_at)}</dd>
                <dt className="text-muted-foreground">Résolue le</dt>
                <dd>{formatDay(complaint.resolved_at)}</dd>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Action d’amélioration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {complaint.improvement_action_id ? (
                <Link to="/dashboard/ameliorations" className="font-medium text-primary hover:underline">
                  {linkedAction ? `${linkedAction.reference} : ${linkedAction.title}` : 'Voir l’action liée'}
                </Link>
              ) : (
                <>
                  <p className="text-muted-foreground">
                    Si le problème risque de se reproduire, planifiez une action pour l’éviter.
                  </p>
                  <Button variant="outline" size="sm" disabled={busy} onClick={handleCreateAction}>
                    Créer une action
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
