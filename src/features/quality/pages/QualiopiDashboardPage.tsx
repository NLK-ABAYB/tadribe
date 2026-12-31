import { useMemo, useState } from 'react'
import { pdf } from '@react-pdf/renderer'
import { Loader2, Shield, Download, Target, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useFormations } from '@/features/catalogue/hooks/use-formations'
import { useTrainers } from '@/features/trainers/hooks/use-trainers'
import { useEnrollments } from '@/features/enrollments/hooks/use-enrollments'
import { useEvaluations } from '@/features/evaluations/hooks/use-evaluations'
import { useAuthContext } from '@/features/auth/auth-context'
import { useOrganizationSettings } from '@/features/settings/hooks/use-settings'
import { toPDFOrgInfo, readOrgSettings } from '@/features/shared/pdf/org-info'
import { useQualiopiMetrics } from '../hooks/use-qualiopi-metrics'
import { useQualiopiAssessments } from '../hooks/use-qualiopi-assessments'
import { IndicatorRow } from '../components/IndicatorRow'
import {
  auditVerdict,
  computeIndicators,
  counted,
  groupByCriterion,
  globalScore,
  simulateToTarget,
  topActions as pickTopActions,
  type Indicator,
} from '../lib/scoring'
import { AuditReportPDF } from '../templates/AuditReportPDF'

const FILTERS: { key: string; label: string; test: (indicator: Indicator) => boolean }[] = [
  { key: 'tous', label: 'Tous', test: () => true },
  { key: 'conforme', label: 'Conformes', test: (i) => i.status === 'conforme' },
  { key: 'partiel', label: 'Partiels', test: (i) => i.status === 'partiel' },
  { key: 'non_conforme', label: 'Non conformes', test: (i) => i.status === 'non_conforme' },
  { key: 'a_evaluer', label: 'À évaluer', test: (i) => i.status === 'a_evaluer' },
  { key: 'non_applicable', label: 'Non concernés', test: (i) => i.status === 'non_applicable' },
]

function scoreColor(score: number) {
  if (score >= 80) return 'text-green-600'
  if (score >= 40) return 'text-orange-600'
  return 'text-red-600'
}

function scoreRingColor(score: number) {
  if (score >= 80) return 'stroke-green-600'
  if (score >= 40) return 'stroke-orange-600'
  return 'stroke-red-600'
}

function ScoreRing({ value }: { value: number }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - value / 100)
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={130} height={130} viewBox="0 0 130 130" className="-rotate-90">
        <circle cx="65" cy="65" r={radius} className="stroke-muted fill-none" strokeWidth="10" />
        <circle
          cx="65"
          cy="65"
          r={radius}
          className={`${scoreRingColor(value)} fill-none transition-all`}
          strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className={`absolute inset-0 flex items-center justify-center text-3xl font-bold ${scoreColor(value)}`}>
        {value}%
      </div>
    </div>
  )
}

export function QualiopiDashboardPage() {
  const { profile } = useAuthContext()
  const orgId = profile?.organization_id ?? null

  const { data: formations, isLoading: formationsLoading } = useFormations()
  const { data: trainers } = useTrainers()
  const { data: enrollments } = useEnrollments()
  const { data: evaluations } = useEvaluations()
  const { data: metrics, isError: metricsError } = useQualiopiMetrics(orgId)
  const { data: assessments, isError: assessmentsError } = useQualiopiAssessments()
  const canAssess = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'
  const { data: organization } = useOrganizationSettings(orgId)

  const [generating, setGenerating] = useState(false)
  const [targetScore, setTargetScore] = useState(95)
  const [filter, setFilter] = useState('tous')

  const indicators = useMemo(() => {
    if (!formations || !trainers || !enrollments || !evaluations || !metrics || !assessments) return []
    return computeIndicators({ formations, trainers, enrollments, evaluations, ...metrics }, assessments)
  }, [formations, trainers, enrollments, evaluations, metrics, assessments])

  const criteria = useMemo(() => groupByCriterion(indicators), [indicators])
  const score = useMemo(() => globalScore(indicators), [indicators])
  const simulation = useMemo(() => simulateToTarget(indicators, targetScore), [indicators, targetScore])

  const topActions = useMemo(() => pickTopActions(indicators), [indicators])
  const verdict = auditVerdict(indicators)
  const activeFilter = FILTERS.find((f) => f.key === filter)!

  async function handleExportPDF() {
    if (!organization) return
    setGenerating(true)
    try {
      const orgInfo = toPDFOrgInfo(organization)
      const settings = readOrgSettings(organization.settings)
      const blob = await pdf(
        <AuditReportPDF
          data={{
            organization: orgInfo,
            generatedAt: new Date().toISOString(),
            globalScore: score,
            verdict,
            criteria,
            topActions,
            legalMentions: settings.legal_mentions ?? null,
          }}
        />,
      ).toBlob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `audit-interne-qualiopi-${new Date().toISOString().slice(0, 10)}.pdf`
      link.click()
      URL.revokeObjectURL(url)
      toast.success('Rapport d\'audit généré')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur')
    } finally {
      setGenerating(false)
    }
  }

  if (metricsError || assessmentsError) {
    return <p className="py-12 text-center text-muted-foreground">Le tableau n’a pas pu être calculé. Rechargez la page.</p>
  }

  if (formationsLoading || indicators.length === 0) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Qualiopi' }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Tableau de bord Qualiopi
          </h1>
          <p className="text-muted-foreground">
            Les {indicators.length} indicateurs du référentiel national qualité, version de novembre 2026
          </p>
        </div>
        <Button onClick={handleExportPDF} disabled={generating || !organization}>
          {generating ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Download className="h-4 w-4 mr-2" />
          )}
          Exporter le rapport d'audit
        </Button>
      </div>

      <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{counted(indicators).length} indicateurs vous concernent</p>
          <p className="mt-1 font-display text-3xl font-semibold">{verdict}</p>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Une partie se calcule à partir de vos données. Pour le reste, ouvrez l’indicateur et indiquez vos preuves :
            tant qu’il est à évaluer, il compte pour zéro.
          </p>
        </div>
        <ScoreRing value={score} />
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrer les indicateurs">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? 'default' : 'outline'}
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.label} ({indicators.filter(f.test).length})
          </Button>
        ))}
      </div>

      <div className="space-y-4">
        {criteria.map((crit) => {
          const visible = crit.indicators.filter(activeFilter.test)
          if (visible.length === 0) return null
          return (
            <Card key={crit.criterion}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-3">
                  <CardTitle className="text-base">
                    Critère {crit.criterion} : {crit.title}
                  </CardTitle>
                  {crit.score !== null && <span className={`font-bold tabular-nums ${scoreColor(crit.score)}`}>{crit.score}%</span>}
                </div>
              </CardHeader>
              <CardContent className="divide-y pt-0">
                {visible.map((indicator) => (
                  <IndicatorRow key={indicator.id} indicator={indicator} canAssess={canAssess} />
                ))}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Simulator */}
      {simulation.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Simulateur : atteindre {targetScore}% de conformité
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex items-center gap-3 text-sm">
              <label htmlFor="target" className="text-muted-foreground">
                Objectif :
              </label>
              <input
                id="target"
                type="range"
                min={50}
                max={100}
                step={5}
                value={targetScore}
                onChange={(e) => setTargetScore(Number(e.target.value))}
                className="flex-1"
              />
              <span className="font-mono w-10 text-right">{targetScore}%</span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Pour passer de <span className="font-semibold">{score}%</span> à{' '}
              <span className="font-semibold">{targetScore}%</span>, actionnez ces indicateurs :
            </p>
            <ol className="space-y-2">
              {simulation.map((step, idx) => (
                <li key={step.indicator.id} className="flex items-start gap-3 text-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold text-xs">
                    {idx + 1}
                  </span>
                  <div className="flex-1">
                    <span className="font-medium">
                      Ind. {step.indicator.id} — {step.indicator.title}
                    </span>
                    <span className="text-muted-foreground"> ({step.indicator.score}% → 100%)</span>
                    <span className="ml-2 text-green-700 font-mono text-xs">
                      +{step.gainPoints}pt → {step.cumulative}%
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {topActions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Target className="h-5 w-5" />
              Plan d'action prioritaire
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {topActions.map((ind) => (
                <li key={ind.id} className="border-l-2 border-primary/30 pl-3">
                  <p className="text-sm font-semibold">
                    Ind. {ind.id} — {ind.title} ({ind.score}%)
                  </p>
                  <ul className="mt-1 ml-4 list-disc text-sm text-muted-foreground space-y-0.5">
                    {ind.actions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
