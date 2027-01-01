import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay } from '@/lib/dates'
import { downloadBlob } from '@/lib/download'
import { findPlan, FOUNDER_PLAN, PLANS, type BillingInterval, type Plan } from '../../../supabase/functions/billing/plans'
import { readAccess } from './access'
import { IntervalSwitch, PlanCard } from './PlanCards'
import { callBilling, useFounderPlaces, useOpenBilling, useSubscription, type Subscription } from './use-billing'

export function BillingPage() {
  const { profile, role } = useAuthContext()
  const { data, isLoading } = useSubscription(role.isAdmin ? profile?.organization_id : null)
  const syncing = useSyncAfterStripe()
  if (!role.isAdmin) return <p className="text-muted-foreground">Seul l’administrateur peut gérer l’abonnement.</p>

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Abonnement</h1>
      {isLoading || syncing ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      ) : data ? (
        <Content subscription={data} />
      ) : (
        <p className="text-sm text-destructive">Votre abonnement n’a pas pu être lu.</p>
      )}
      <ExportCard />
    </div>
  )
}

/** Back from Stripe: read the result at once instead of waiting for its notification. */
function useSyncAfterStripe() {
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const result = params.get('paiement')
  useEffect(() => {
    if (!result) return
    callBilling({ action: 'sync' })
      .then(() => {
        if (result === 'ok') toast.success('Votre abonnement est enregistré')
      })
      .catch((error: Error) => toast.error(error.message))
      .finally(async () => {
        await queryClient.invalidateQueries({ queryKey: ['subscription'] })
        setParams({}, { replace: true })
      })
  }, [result, queryClient, setParams])
  return result !== null
}

function describe(subscription: Subscription): string {
  const access = readAccess(subscription)
  if (access.kind === 'offert') return 'Votre accès est offert, sans limite de durée.'
  if (access.kind === 'essai') {
    return `Essai gratuit jusqu’au ${formatDay(subscription.trial_ends_at)}. Si vous choisissez une offre avant, le premier paiement attend la fin de l’essai, ou part tout de suite s’il reste moins de deux jours.`
  }
  if (access.kind === 'termine') {
    return 'Votre accès complet est terminé. Vos données restent lisibles et exportables, et vous pouvez finir les formations en cours. Choisissez une offre pour en créer de nouvelles.'
  }
  const plan = findPlan(subscription.plan)
  const name = `Offre ${plan?.name ?? ''}, payée ${subscription.billing_interval === 'year' ? 'à l’année' : 'au mois'}.`
  if (access.kind === 'impaye') return `${name} Le dernier paiement a été refusé : vérifiez votre moyen de paiement.`
  if (subscription.cancel_at) return `${name} Elle s’arrête le ${formatDay(subscription.cancel_at)} et ne sera pas renouvelée.`
  return `${name} Prochain paiement le ${formatDay(subscription.current_period_end)}.`
}

function Content({ subscription }: { subscription: Subscription }) {
  const open = useOpenBilling()
  const subscribed = subscription.status === 'actif' || subscription.status === 'impaye'
  return (
    <>
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <p className="max-w-2xl">{describe(subscription)}</p>
          {subscription.stripe_customer_id && (subscribed || subscription.status === 'termine') && (
            <Button
              disabled={open.isPending}
              onClick={() => open.mutate({ action: 'portal' }, { onError: (error) => toast.error(error.message) })}
            >
              {open.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {subscribed ? 'Gérer mon abonnement' : 'Voir mes factures'}
            </Button>
          )}
        </CardContent>
      </Card>
      {subscribed ? (
        <p className="text-sm text-muted-foreground">
          « Gérer mon abonnement » ouvre une page sécurisée de Stripe : factures, carte, changement d’offre et résiliation.
        </p>
      ) : (
        <PlanChoice />
      )}
    </>
  )
}

function PlanChoice() {
  const [interval, setInterval] = useState<BillingInterval>('month')
  const [accepted, setAccepted] = useState(false)
  const { data: places } = useFounderPlaces()
  const open = useOpenBilling()

  const button = (plan: Plan) => {
    const chosen = open.variables?.action === 'checkout' && open.variables.plan === plan.id
    return (
      <Button
        className="w-full"
        disabled={!accepted || open.isPending}
        onClick={() =>
          open.mutate(
            { action: 'checkout', plan: plan.id, interval: plan.month ? interval : 'year', accept_terms: accepted },
            { onError: (error) => toast.error(error.message) },
          )
        }
      >
        {open.isPending && chosen && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Choisir cette offre
      </Button>
    )
  }

  return (
    <section aria-label="Choisir une offre" className="space-y-6">
      <IntervalSwitch value={interval} onChange={setInterval} />
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
          checked={accepted}
          onChange={(event) => setAccepted(event.target.checked)}
        />
        <span>
          J’accepte les{' '}
          <Link to="/conditions-de-vente" target="_blank" className="text-primary underline">
            conditions de vente
          </Link>{' '}
          et l’accord de{' '}
          <Link to="/sous-traitance" target="_blank" className="text-primary underline">
            traitement des données
          </Link>
          . À cocher avant de choisir une offre.
        </span>
      </label>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((plan) => (
          <PlanCard key={plan.id} plan={plan} interval={interval}>
            {button(plan)}
          </PlanCard>
        ))}
        {places !== undefined && places > 0 && (
          <PlanCard plan={FOUNDER_PLAN} interval="year" note={places === 1 ? 'Dernière place' : `${places} places restantes`}>
            {button(FOUNDER_PLAN)}
          </PlanCard>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        TVA non applicable, article 293 B du CGI. Paiement sécurisé par Stripe. Résiliation à tout moment, effective à la fin de la
        période payée.
      </p>
    </section>
  )
}

function ExportCard() {
  const [progress, setProgress] = useState<string | null>(null)
  async function run() {
    setProgress('0 %')
    try {
      const { exportData } = await import('./export-data')
      const blob = await exportData((done, total) => setProgress(`${Math.round((done / total) * 100)} %`))
      downloadBlob(blob, `tadribe-export-${new Date().toISOString().slice(0, 10)}.zip`)
    } catch {
      toast.error('L’export n’a pas abouti. Aucun fichier n’a été créé, réessayez.')
    } finally {
      setProgress(null)
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Récupérer vos données</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Un fichier ZIP avec un tableau par rubrique, lisible dans Excel. Il contient des données personnelles, parfois
          confidentielles : gardez-le en lieu sûr. Les fichiers ajoutés se téléchargent depuis la page Documents.
        </p>
        <Button variant="outline" onClick={run} disabled={progress !== null}>
          {progress === null ? <Download className="mr-2 h-4 w-4" /> : <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {progress ?? 'Exporter mes données'}
        </Button>
      </CardContent>
    </Card>
  )
}
