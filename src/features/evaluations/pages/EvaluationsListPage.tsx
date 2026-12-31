import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Plus, Star, Search, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { EVAL_TYPES } from '@/lib/constants'
import { useEvaluations, useCreateEvaluation, type EvaluationWithRelations } from '../hooks/use-evaluations'
import { useAuthContext } from '@/features/auth/auth-context'
import { EvaluationForm, type EvaluationFormData } from '../components/EvaluationForm'
import { formatRating, surveySummary, TRAINEE_SURVEYS } from '../lib/survey'
import { SurveySendingForm } from '../components/SurveySendingForm'
import { useOnboardingSettings } from '@/features/welcome/use-welcome'
import { useRole } from '@/lib/hooks/use-role'
import { Breadcrumb } from '@/components/layout/Breadcrumb'

const TYPE_VARIANT: Record<string, 'default' | 'secondary' | 'success' | 'warning' | 'outline'> = {
  positionnement: 'secondary',
  formative: 'default',
  sommative: 'default',
  satisfaction_chaud: 'warning',
  satisfaction_froid: 'outline',
  satisfaction_entreprise: 'secondary',
  satisfaction_financeur: 'secondary',
  evaluation_enseignements: 'warning',
  insertion_3m: 'success',
  insertion_6m: 'success',
  insertion_12m: 'success',
}

export function EvaluationsListPage() {
  const { profile } = useAuthContext()
  const { data: evaluations, isLoading } = useEvaluations()
  const createEvaluation = useCreateEvaluation()
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const [showSending, setShowSending] = useState(false)
  const { isStaff } = useRole(profile)
  const { data: settings } = useOnboardingSettings(isStaff ? profile?.organization_id : null)
  const isAutomatic = settings?.survey_auto_trainees || settings?.survey_auto_companies
  const [search, setSearch] = useState('')
  const [searchParams] = useSearchParams()
  const [typeFilter, setTypeFilter] = useState(searchParams.get('type') ?? '')

  const filtered = evaluations?.filter((e) => {
    const term = search.toLowerCase()
    const matchesSearch = e.title.toLowerCase().includes(term) ||
      e.sessions?.formations?.title?.toLowerCase().includes(term) ||
      false
    const matchesType = !typeFilter || e.eval_type === typeFilter
    return matchesSearch && matchesType
  })

  const audiences = [
    { label: 'Stagiaires', types: TRAINEE_SURVEYS },
    { label: 'Entreprises', types: ['satisfaction_entreprise'] },
    { label: 'Financeurs', types: ['satisfaction_financeur'] },
  ].map(({ label, types }) => ({
    label,
    ...surveySummary(evaluations?.filter((e) => (types as readonly string[]).includes(e.eval_type)) ?? []),
  }))

  async function handleCreate(data: EvaluationFormData) {
    if (!profile?.organization_id) return
    try {
      const evaluation = await createEvaluation.mutateAsync({
        organization_id: profile.organization_id,
        title: data.title,
        eval_type: data.eval_type,
        session_id: data.session_id || null,
        questions: [],
      })
      toast.success('Évaluation créée')
      navigate(`/dashboard/evaluations/${evaluation.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Évaluations' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Évaluations</h1>
          <p className="text-muted-foreground">
            Questionnaires de satisfaction, positionnement et insertion
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStaff && settings !== undefined && (
            <Button variant="outline" aria-expanded={showSending} onClick={() => setShowSending(!showSending)}>
              Envoi automatique : {isAutomatic ? 'activé' : 'désactivé'}
            </Button>
          )}
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle évaluation
          </Button>
        </div>
      </div>

      {showSending && settings !== undefined && (
        <SurveySendingForm settings={settings} onSaved={() => setShowSending(false)} />
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nouvelle évaluation</CardTitle>
          </CardHeader>
          <CardContent>
            <EvaluationForm onSubmit={handleCreate} isSubmitting={createEvaluation.isPending} />
          </CardContent>
        </Card>
      )}

      {audiences.some((a) => a.average !== null) && (
        <dl className="flex flex-wrap gap-x-10 gap-y-3">
          {audiences.map(({ label, average, responses }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-lg font-semibold">
                {average === null ? '—' : formatRating(average)}
                <span className="ml-2 text-sm font-normal text-muted-foreground">
                  {responses === 0 ? 'aucune réponse' : `${responses} réponse${responses > 1 ? 's' : ''}`}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="flex h-10 rounded-md border border-input bg-card px-3 py-2 text-sm"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="">Tous types</option>
          {Object.entries(EVAL_TYPES).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !filtered?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Star className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">Aucune évaluation</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {search || typeFilter ? 'Aucun résultat' : 'Créez une évaluation'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((evaluation) => (
            <Link key={evaluation.id} to={`/dashboard/evaluations/${evaluation.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{evaluation.title}</CardTitle>
                    <Badge variant={TYPE_VARIANT[evaluation.eval_type] ?? 'secondary'}>
                      {EVAL_TYPES[evaluation.eval_type]}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {evaluation.sessions?.formations?.title && (
                      <p>{evaluation.sessions.formations.title}</p>
                    )}
                    {evaluation.sessions?.code && (
                      <p className="font-mono text-xs">{evaluation.sessions.code}</p>
                    )}
                    {evaluation.scheduled_date && (
                      <p>Prévue : {new Date(evaluation.scheduled_date).toLocaleDateString('fr-FR')}</p>
                    )}
                    <p>{Array.isArray(evaluation.questions) ? evaluation.questions.length : 0} question(s)</p>
                    <ResponseLine evaluation={evaluation} />
                  </div>
                  {!evaluation.is_active && <Badge variant="outline" className="mt-2">Inactif</Badge>}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

function ResponseLine({ evaluation }: { evaluation: EvaluationWithRelations }) {
  const { average, responses } = surveySummary([evaluation])
  if (responses === 0) return <p>Aucune réponse</p>
  return (
    <p>
      {responses} réponse{responses > 1 ? 's' : ''}
      {average !== null && <span className="font-medium text-foreground">, {formatRating(average)}</span>}
    </p>
  )
}
