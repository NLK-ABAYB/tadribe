import { Link } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, ChevronDown, CircleDashed, CircleHelp, Lock, XCircle } from 'lucide-react'
import { Badge, type BadgeProps } from '@/components/ui/badge'
import { STATUS_LABELS, type Indicator, type IndicatorStatus } from '../lib/scoring'
import { SCOPE_LABELS } from '../lib/referential'
import { AssessmentForm } from './AssessmentForm'

const STATUS_STYLES: Record<IndicatorStatus, { icon: typeof CheckCircle2; color: string; badge: BadgeProps['variant'] }> = {
  conforme: { icon: CheckCircle2, color: 'text-green-700', badge: 'success' },
  partiel: { icon: AlertTriangle, color: 'text-orange-600', badge: 'warning' },
  non_conforme: { icon: XCircle, color: 'text-red-600', badge: 'destructive' },
  a_evaluer: { icon: CircleHelp, color: 'text-apricot-ink', badge: 'warning' },
  non_applicable: { icon: CircleDashed, color: 'text-muted-foreground', badge: 'outline' },
  masque: { icon: Lock, color: 'text-muted-foreground', badge: 'outline' },
}

export function IndicatorRow({ indicator, canAssess }: { indicator: Indicator; canAssess: boolean }) {
  const { icon: Icon, color, badge } = STATUS_STYLES[indicator.status]
  const scored = !['a_evaluer', 'non_applicable', 'masque'].includes(indicator.status)
  const assessed = indicator.source === 'organisme'
  const toDo = indicator.status !== 'conforme' && indicator.status !== 'non_applicable' && indicator.status !== 'masque'

  return (
    <details className="group">
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-md py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${color}`} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium">
              <span className="tabular-nums text-muted-foreground">{indicator.id}.</span> {indicator.title}
            </span>
            <Badge variant={badge}>{STATUS_LABELS[indicator.status]}</Badge>
            {indicator.outdated && <Badge variant="warning">À revoir</Badge>}
          </div>
          <p className="mt-0.5 break-words text-sm text-muted-foreground">
            {assessed && indicator.assessment?.evidence ? indicator.assessment.evidence : indicator.evidence}
          </p>
        </div>
        {scored && <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{indicator.score}%</span>}
        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>

      <div className="grid gap-6 pb-6 sm:pl-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4 text-sm">
          <p className="leading-relaxed">{indicator.statement}</p>
          <div>
            <p className="font-medium">Niveau attendu</p>
            <p className="text-muted-foreground">{indicator.expected}</p>
          </div>
          <div>
            <p className="font-medium">Exemples de preuves</p>
            <ul className="ml-4 list-disc text-muted-foreground">
              {indicator.proofs.map((proof) => <li key={proof}>{proof}</li>)}
            </ul>
          </div>
          <p className="text-muted-foreground">
            {indicator.strict
              ? 'Un respect partiel entraîne déjà une non-conformité majeure.'
              : 'Un respect partiel entraîne une non-conformité mineure.'}
            {indicator.scope !== 'commun' && ` Indicateur réservé à : ${SCOPE_LABELS[indicator.scope].toLowerCase()}.`}
          </p>
        </div>

        <div className="space-y-4 text-sm">
          <div>
            <p className="font-medium">Ce que montre votre CRM</p>
            <p className="text-muted-foreground">{indicator.evidence}</p>
          </div>
          {indicator.toConfirm && toDo && (
            <div>
              <p className="font-medium">À confirmer par vous</p>
              <p className="text-muted-foreground">{indicator.toConfirm}</p>
            </div>
          )}
          {toDo && indicator.actions.length > 0 && (
            <div>
              <p className="font-medium">À faire</p>
              <ul className="ml-4 list-disc text-muted-foreground">
                {indicator.actions.map((action) => <li key={action}>{action}</li>)}
              </ul>
            </div>
          )}
          {indicator.href && (
            <Link to={indicator.href} className="inline-block font-medium text-primary underline-offset-4 hover:underline">
              Ouvrir la page concernée
            </Link>
          )}
          {canAssess && indicator.status !== 'masque' && (
            <AssessmentForm key={`${indicator.assessment?.status}|${indicator.assessment?.evidence}`} indicator={indicator} />
          )}
          {assessed && (
            <p className="text-xs text-muted-foreground">
              Évalué par votre équipe le {new Date(indicator.assessment!.assessed_at).toLocaleDateString('fr-FR')}
            </p>
          )}
        </div>
      </div>
    </details>
  )
}
