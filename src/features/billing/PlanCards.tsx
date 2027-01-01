import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SIGNATURE_LIVE, type BillingInterval, type Plan } from '../../../supabase/functions/billing/plans'

export function IntervalSwitch({ value, onChange }: { value: BillingInterval; onChange: (value: BillingInterval) => void }) {
  return (
    <div role="group" aria-label="Rythme de paiement" className="inline-flex rounded-full border bg-card p-1">
      {(['month', 'year'] as const).map((interval) => (
        <button
          key={interval}
          type="button"
          aria-pressed={value === interval}
          onClick={() => onChange(interval)}
          className={cn(
            'rounded-full px-4 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            value === interval ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {interval === 'month' ? 'Par mois' : 'Par an, 2 mois offerts'}
        </button>
      ))}
    </div>
  )
}

export function PlanCard({ plan, interval, note, children }: { plan: Plan; interval: BillingInterval; note?: string; children: ReactNode }) {
  const monthly = interval === 'month' && plan.month !== undefined
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-6 text-card-foreground">
      <h3 className="text-xl font-semibold">{plan.name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{plan.who}</p>
      <p className="mt-5">
        <span className="font-display text-4xl font-semibold tabular-nums">{monthly ? plan.month : plan.year} €</span>{' '}
        <span className="text-muted-foreground">{monthly ? 'par mois' : 'par an'}</span>
      </p>
      {note && <p className="mt-1 text-sm font-medium text-apricot-ink">{note}</p>}
      <ul className="mb-6 mt-5 space-y-2 text-sm">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2">
            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            {feature}
          </li>
        ))}
        <li className="flex gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          {SIGNATURE_LIVE
            ? `${plan.signatures} signatures électroniques à distance par mois`
            : `Bientôt : ${plan.signatures} signatures électroniques à distance par mois`}
        </li>
      </ul>
      <div className="mt-auto">{children}</div>
    </div>
  )
}
