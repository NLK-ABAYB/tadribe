import { Navigate, Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, MapPin, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PeopleGroup } from '@/components/brand/People'
import { cn } from '@/lib/utils'
import { SESSION_STATUSES } from '@/lib/constants'
import { useAlerts } from '@/features/alerts/use-alerts'
import { useAuthContext } from '@/features/auth/auth-context'
import { useSessions } from '@/features/sessions/hooks/use-sessions'
import { useDashboardStats, type DashboardStats } from '../hooks/use-dashboard-stats'
import { selectUpcomingSessions } from '../lib/upcoming-sessions'

function formatEuros(value: number): string {
  return value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
}

function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count > 1 ? pluralForm : singular}`
}

function formatToday(): string {
  const label = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function DashboardPage() {
  const { profile, role } = useAuthContext()
  const { data: stats, isLoading, isError } = useDashboardStats()

  if (role.isApprenant) return <Navigate to="/mon-espace" replace />
  if (role.isEntreprise) return <Navigate to="/espace-entreprise" replace />

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="relative flex items-center md:min-h-36 overflow-hidden rounded-2xl bg-primary px-6 py-6 text-primary-foreground sm:px-8">
        <div className="relative z-10">
          <h1 className="text-3xl font-semibold tracking-tight">Bonjour {profile?.first_name}</h1>
          <p className="mt-1 text-primary-foreground/80">{formatToday()}</p>
        </div>
        <PeopleGroup className="absolute -bottom-6 right-4 hidden h-40 md:block" />
      </div>

      {isLoading && <DashboardSkeleton />}
      {isError && (
        <p className="py-12 text-center text-destructive">
          Impossible de charger le tableau de bord. Rechargez la page pour réessayer.
        </p>
      )}

      {stats && (
        <>
          <div className="grid items-start gap-6 lg:grid-cols-3">
            <UpcomingSessions className={role.isStaff ? 'lg:col-span-2' : 'lg:col-span-3'} />
            {role.isStaff && <TodoList />}
          </div>
          {role.isStaff && (
            <>
              <MoneyRow stats={stats} />
              <ActivityStrip stats={stats} />
            </>
          )}
        </>
      )}
    </div>
  )
}

function UpcomingSessions({ className }: { className?: string }) {
  const { data: sessions, isLoading, isError } = useSessions()
  const upcoming = selectUpcomingSessions(sessions ?? [])

  return (
    <Card className={className}>
      <div className="flex items-center justify-between px-6 pt-5">
        <h2 className="text-lg font-semibold">Prochaines sessions</h2>
        <Link to="/dashboard/sessions" className="text-sm font-semibold text-primary hover:underline">
          Tout voir
        </Link>
      </div>

      {isLoading ? (
        <div className="m-6 h-32 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      ) : isError ? (
        <p className="px-6 py-8 text-sm text-destructive">
          Impossible de charger les sessions. Rechargez la page pour réessayer.
        </p>
      ) : upcoming.length === 0 ? (
        <div className="flex flex-col items-start gap-4 px-6 pb-6 pt-3">
          <p className="text-muted-foreground">Aucune session à venir. Planifiez la prochaine pour la voir ici.</p>
          <Button asChild variant="outline">
            <Link to="/dashboard/sessions">
              <CalendarDays className="mr-2 h-4 w-4" />
              Planifier une session
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="p-3">
          {upcoming.map((session) => {
            const start = new Date(session.start_date)
            const PlaceIcon = session.is_remote ? Video : MapPin
            const place = session.is_remote ? 'Distanciel' : session.locations?.name ?? 'Lieu à définir'
            return (
              <li key={session.id}>
                <Link
                  to={`/dashboard/sessions/${session.id}`}
                  className="flex items-center gap-4 rounded-lg p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg bg-apricot-soft text-apricot-ink">
                    <span className="font-display text-lg font-semibold leading-none">{start.getDate()}</span>
                    <span className="mt-0.5 text-xs leading-none">
                      {start.toLocaleDateString('fr-FR', { month: 'short' })}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{session.formations?.title ?? 'Session'}</p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <PlaceIcon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">
                        {place}
                        {session.trainers && `, avec ${session.trainers.first_name} ${session.trainers.last_name}`}
                      </span>
                    </p>
                  </div>
                  {session.status && (
                    <Badge variant={session.status === 'en_cours' ? 'success' : 'secondary'} className="hidden sm:inline-flex">
                      {SESSION_STATUSES[session.status]}
                    </Badge>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function TodoList() {
  const { data: alerts, isError } = useAlerts()
  return (
    <Card>
      <div className="flex items-center justify-between px-6 pt-5">
        <h2 className="text-lg font-semibold">À traiter</h2>
        <Link to="/dashboard/alertes" className="text-sm font-semibold text-primary hover:underline">
          Régler
        </Link>
      </div>
      {isError ? (
        <p className="px-6 pb-6 pt-3 text-destructive">Les alertes n’ont pas pu être lues.</p>
      ) : !alerts ? (
        <div className="mx-6 mb-6 mt-3 h-24 animate-pulse rounded-lg bg-muted" />
      ) : alerts.length === 0 ? (
        <p className="flex items-center gap-2 px-6 pb-6 pt-3 text-muted-foreground">
          <Check className="h-4 w-4 shrink-0 text-primary" />
          Rien en attente.
        </p>
      ) : (
        <ul className="p-3">
          {alerts.map((alert) => (
            <li key={alert.label}>
              <Link
                to={alert.href}
                className="flex items-center gap-3 rounded-lg p-3 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-apricot" />
                <span className="flex-1">{alert.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function MoneyRow({ stats }: { stats: DashboardStats }) {
  const { invoices, funding } = stats
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <MoneyCard
        title="Facturation"
        href="/dashboard/factures"
        amount={invoices.caMoisEnCours}
        caption="encaissés ce mois-ci"
        done={{ label: 'Encaissé au total', value: invoices.montantPaye }}
        remaining={{ label: 'Reste dû', value: invoices.montantDu }}
        barTotal={invoices.montantPaye + invoices.montantDu}
        note={
          invoices.facturesEnRetard > 0
            ? `${plural(invoices.facturesEnRetard, 'facture')} en retard`
            : `${plural(invoices.enAttente, 'facture')} en attente de règlement`
        }
      />
      <MoneyCard
        title="Financements"
        href="/dashboard/financements"
        amount={funding.totalGranted}
        caption="accordés par les financeurs"
        done={{ label: 'Accordé', value: funding.totalGranted }}
        remaining={{ label: 'Demandé, pas encore accordé', value: Math.max(funding.totalRequested - funding.totalGranted, 0) }}
        barTotal={Math.max(funding.totalRequested, funding.totalGranted)}
        note={`${plural(funding.enInstruction, 'dossier')} en attente de réponse`}
      />
    </div>
  )
}

interface MoneyCardProps {
  title: string
  href: string
  amount: number
  caption: string
  done: { label: string; value: number }
  remaining: { label: string; value: number }
  barTotal: number
  note: string
}

function MoneyCard({ title, href, amount, caption, done, remaining, barTotal, note }: MoneyCardProps) {
  const percent = barTotal > 0 ? Math.round((done.value / barTotal) * 100) : 0
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link to={href} className="text-sm font-semibold text-primary hover:underline">
          Voir le détail
        </Link>
      </div>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-4xl font-semibold tabular-nums tracking-tight">{formatEuros(amount)}</span>
        <span className="text-muted-foreground">{caption}</span>
      </p>
      <div className={cn('mt-5 h-2.5 overflow-hidden rounded-full', barTotal > 0 ? 'bg-apricot' : 'bg-muted')}>
        <div className="h-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
      <dl className="mt-3 flex justify-between gap-4 text-sm">
        <div>
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-primary" />
            {done.label}
          </dt>
          <dd className="font-semibold tabular-nums">{formatEuros(done.value)}</dd>
        </div>
        <div className="text-right">
          <dt className="flex items-center justify-end gap-1.5 text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-apricot" />
            {remaining.label}
          </dt>
          <dd className="font-semibold tabular-nums">{formatEuros(remaining.value)}</dd>
        </div>
      </dl>
      <p className="mt-4 border-t pt-4 text-sm text-muted-foreground">{note}</p>
    </Card>
  )
}

function ActivityStrip({ stats }: { stats: DashboardStats }) {
  const items = [
    { label: 'Apprenants en formation', value: stats.enrollments.enFormation, href: '/dashboard/inscriptions' },
    { label: 'Sessions en cours', value: stats.sessions.enCours, href: '/dashboard/sessions' },
    { label: 'Formations actives', value: stats.formations.active, href: '/dashboard/formations' },
    { label: 'Formateurs', value: stats.trainers.total, href: '/dashboard/formateurs' },
    { label: 'Entreprises clientes', value: stats.companies.active, href: '/dashboard/entreprises' },
  ]
  return (
    <section aria-labelledby="activity-title">
      <h2 id="activity-title" className="mb-3 text-lg font-semibold">Votre organisme</h2>
      <Card className="grid grid-cols-2 gap-1 p-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.label}
            to={item.href}
            className="rounded-lg p-3 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="block font-display text-2xl font-semibold tabular-nums">{item.value}</span>
            <span className="text-sm text-muted-foreground">{item.label}</span>
          </Link>
        ))}
      </Card>
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Chargement du tableau de bord" className="grid animate-pulse gap-6 motion-reduce:animate-none lg:grid-cols-3">
      <div className="h-64 rounded-lg bg-muted lg:col-span-2" />
      <div className="h-64 rounded-lg bg-muted" />
    </div>
  )
}
