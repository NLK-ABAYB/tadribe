import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { FOUNDER_PLAN, PLANS, type BillingInterval } from '../../../supabase/functions/billing/plans'
import { IntervalSwitch, PlanCard } from './PlanCards'
import { useFounderPlaces } from './use-billing'

export function PricingSection() {
  const [interval, setInterval] = useState<BillingInterval>('month')
  const { data: places } = useFounderPlaces()

  return (
    <section id="tarifs" className="scroll-mt-6 border-t py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Un mois pour essayer, puis un prix simple</h2>
        <p className="mb-8 mt-4 max-w-xl text-lg text-muted-foreground">
          L’essai est gratuit et sans carte bancaire. Vous choisissez une offre seulement si Tadribe vous convient.
        </p>
        <IntervalSwitch value={interval} onChange={setInterval} />
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <PlanCard key={plan.id} plan={plan} interval={interval}>
              <Button asChild className="w-full">
                <Link to="/register">Essayer gratuitement</Link>
              </Button>
            </PlanCard>
          ))}
          {places !== undefined && places > 0 && (
            <PlanCard plan={FOUNDER_PLAN} interval="year" note={places === 1 ? 'Dernière place' : `${places} places restantes`}>
              <Button asChild variant="apricot" className="w-full">
                <Link to="/register">Essayer gratuitement</Link>
              </Button>
            </PlanCard>
          )}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          TVA non applicable, article 293 B du CGI : vous payez exactement le prix affiché. Résiliation à tout moment, effective à la
          fin de la période payée. Offres réservées aux professionnels.{' '}
          <Link to="/conditions-de-vente" className="underline hover:text-foreground">
            Conditions de vente
          </Link>
        </p>
      </div>
    </section>
  )
}
