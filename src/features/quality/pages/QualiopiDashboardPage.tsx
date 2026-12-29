import { useMemo, useState } from 'react'
import { pdf } from '@react-pdf/renderer'
import {
  Loader2,
  Shield,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Download,
  Target,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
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
import {
  computeIndicators,
  groupByCriterion,
  globalScore,
  simulateToTarget,
  type IndicatorStatus,
} from '../lib/scoring'
import { AuditReportPDF } from '../templates/AuditReportPDF'

const STATUS_CONFIG: Record<
  IndicatorStatus,
  { icon: typeof CheckCircle2; color: string; bg: string; badge: 'success' | 'warning' | 'destructive'; label: string }
> = {
  conforme: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', badge: 'success', label: 'Conforme' },
  partiel: { icon: AlertTriangle, color: 'text-orange-600', bg: 'bg-orange-50', badge: 'warning', label: 'Partiel' },
  non_conforme: { icon: XCircle, color: 'text-red-600', bg: 'bg-red-50', badge: 'destructive', label: 'Non conforme' },
}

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
  const { data: metrics } = useQualiopiMetrics(orgId)
  const { data: organization } = useOrganizationSettings(orgId)

  const [generating, setGenerating] = useState(false)
  const [targetScore, setTargetScore] = useState(95)

  const indicators = useMemo(() => {
    if (!formations || !trainers || !enrollments || !evaluations || !metrics) return []
    return computeIndicators({
      formations,
      trainers,
      enrollments,
      evaluations,
      ...metrics,
    })
  }, [formations, trainers, enrollments, evaluations, metrics])

  const criteria = useMemo(() => groupByCriterion(indicators), [indicators])
  const score = useMemo(() => globalScore(indicators), [indicators])
  const simulation = useMemo(() => simulateToTarget(indicators, targetScore), [indicators, targetScore])

  const topActions = useMemo(() => {
    return [...indicators]
      .filter((i) => i.score < 80)
      .sort((a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight)
      .slice(0, 5)
  }, [indicators])

  const conformeCount = indicators.filter((i) => i.status === 'conforme').length
  const partielCount = indicators.filter((i) => i.status === 'partiel').length
  const nonConformeCount = indicators.filter((i) => i.status === 'non_conforme').length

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

  if (formationsLoading || !metrics) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  const verdict =
    score >= 80 ? 'Prêt pour l\'audit' : score >= 60 ? 'Audit possible avec réserves' : 'Audit non recommandé'

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Qualiopi' }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2">
            <Shield className="h-8 w-8" />
            Prêt pour l'audit Qualiopi
          </h1>
          <p className="text-muted-foreground">
            Conformité au Référentiel National Qualité (7 critères, {indicators.length || 20} indicateurs suivis sur 32)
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

      {/* Global score + status overview */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center md:col-span-2">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Score global</p>
            <p className={`text-4xl font-bold mt-1 ${scoreColor(score)}`}>{verdict}</p>
            <p className="text-sm text-muted-foreground mt-2">
              Calculé en temps réel depuis les données CRM (pondération par indicateur).
            </p>
          </div>
          <ScoreRing value={score} />
        </Card>
        <Card className="border-green-200">
          <CardContent className="pt-6 flex items-center gap-4">
            <CheckCircle2 className="h-10 w-10 text-green-600" />
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase">Conforme</p>
              <p className="text-3xl font-bold text-green-600">{conformeCount}</p>
            </div>
          </CardContent>
        </Card>
        <div className="flex flex-col gap-4">
          <Card className="border-orange-200">
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 text-orange-600" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">Partiel</p>
                <p className="text-xl font-bold text-orange-600">{partielCount}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="border-red-200">
            <CardContent className="pt-4 pb-4 flex items-center gap-3">
              <XCircle className="h-6 w-6 text-red-600" />
              <div>
                <p className="text-xs font-medium text-muted-foreground">Non conforme</p>
                <p className="text-xl font-bold text-red-600">{nonConformeCount}</p>
              </div>
            </CardContent>
          </Card>
        </div>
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

      {/* By criterion */}
      <div className="space-y-4">
        {criteria.map((crit) => (
          <Card key={crit.criterion}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">
                  Critère {crit.criterion} — {crit.title}
                </CardTitle>
                <span className={`font-bold ${scoreColor(crit.score)}`}>{crit.score}%</span>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-2">
                {crit.indicators.map((ind) => {
                  const config = STATUS_CONFIG[ind.status]
                  const Icon = config.icon
                  return (
                    <div key={ind.id} className={`flex items-start gap-3 rounded-md p-3 ${config.bg}`}>
                      <Icon className={`h-5 w-5 mt-0.5 shrink-0 ${config.color}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-muted-foreground">Ind. {ind.id}</span>
                          <span className="text-sm font-semibold">{ind.title}</span>
                          <Badge variant={config.badge}>{config.label}</Badge>
                          <span className={`ml-auto text-sm font-mono ${scoreColor(ind.score)}`}>{ind.score}%</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{ind.details}</p>
                        <p className="text-xs text-muted-foreground mt-1">{ind.evidence}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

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
