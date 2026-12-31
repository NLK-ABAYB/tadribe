import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { useLocations } from '@/features/sessions/hooks/use-locations'
import { useTeamMembers } from '@/features/settings/hooks/use-settings'
import { formatDay } from '@/lib/dates'
import { readChecks, summarize } from './accessibility'
import { DisabilityPartnersCard } from './DisabilityPartnersCard'
import { useSupportedLearners } from './use-disability'

export function DisabilityPage() {
  const { profile, role } = useAuthContext()

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Handicap' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Handicap</h1>
        <p className="text-muted-foreground">À qui s’adresser et comment accueillir une personne handicapée (Ind. 26)</p>
      </div>
      <ReferentCard organizationId={profile?.organization_id} isAdmin={profile?.role === 'admin_of'} />
      <DisabilityPartnersCard canEdit={role.isStaff} />
      {role.isStaff && (
        <>
          <LearnersCard />
          <PlacesCard />
        </>
      )}
    </div>
  )
}

function ReferentCard({ organizationId, isAdmin }: { organizationId?: string | null; isAdmin: boolean }) {
  const { data: members, isLoading, isError } = useTeamMembers(organizationId)
  const referents = members?.filter((m) => m.is_referent_handicap && m.is_active !== false) ?? []

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Référent handicap</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-destructive">Impossible de charger le référent.</p>
        ) : referents.length ? (
          referents.map((m) => (
            <div key={m.id}>
              <p className="font-medium">{m.first_name} {m.last_name}</p>
              <p className="break-words text-muted-foreground">{[m.email, m.phone].filter(Boolean).join(', ')}</p>
            </div>
          ))
        ) : (
          <>
            <p>Personne n’est désigné. Un référent est obligatoire, même si vous n’accueillez aucune personne handicapée.</p>
            {isAdmin && (
              <Button size="sm" variant="outline" asChild>
                <Link to="/dashboard/parametres">Désigner un référent</Link>
              </Button>
            )}
          </>
        )}
        <p className="text-muted-foreground">
          Le référent accueille la personne, évalue ses besoins avec elle, organise les aménagements et sollicite les partenaires.
        </p>
      </CardContent>
    </Card>
  )
}

function LearnersCard() {
  const { data: enrollments, isLoading, isError } = useSupportedLearners()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Personnes accompagnées</CardTitle>
      </CardHeader>
      <CardContent className="text-sm">
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-destructive">Impossible de charger les parcours.</p>
        ) : !enrollments?.length ? (
          <p className="text-muted-foreground">Aucun parcours en cours ou à venir ne concerne une personne qui a signalé un handicap.</p>
        ) : (
          <ul className="divide-y">
            {enrollments.map((e) => {
              const pending = e.individual_adaptations.filter((a) => !a.implemented_at).length
              const done = e.individual_adaptations.length - pending
              const helpers = [...new Set(e.individual_adaptations.flatMap((a) => a.disability_partners?.name ?? []))]
              return (
                <li key={e.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 space-y-1">
                    <Link to={`/dashboard/inscriptions/${e.id}`} className="font-medium hover:underline">
                      {e.beneficiaries.first_name} {e.beneficiaries.last_name}
                    </Link>
                    <p className="text-muted-foreground">
                      {e.sessions?.formations?.title ?? 'Formation'}, début le {formatDay(e.sessions?.start_date)}
                    </p>
                    {helpers.length > 0 && <p className="text-muted-foreground">Avec l’aide de {helpers.join(', ')}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!e.beneficiaries.beneficiary_private?.disability_consent && <Badge variant="destructive">Accord RGPD manquant</Badge>}
                    {pending > 0 && <Badge variant="warning">{pending} à mettre en place</Badge>}
                    {done > 0 && <Badge variant="success">{done} en place</Badge>}
                    {pending + done === 0 && <Badge variant="outline">Aucun aménagement noté</Badge>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

function PlacesCard() {
  const { data: locations, isLoading, isError } = useLocations()
  const active = locations?.filter((l) => l.is_active !== false) ?? []

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">Accessibilité des lieux</CardTitle>
        <Button size="sm" variant="outline" asChild>
          <Link to="/dashboard/lieux">Contrôler</Link>
        </Button>
      </CardHeader>
      <CardContent className="text-sm">
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-destructive">Impossible de charger les lieux.</p>
        ) : !active.length ? (
          <p className="text-muted-foreground">Aucun lieu enregistré.</p>
        ) : (
          <ul className="divide-y">
            {active.map((location) => {
              const { label, isAccessible } = summarize(readChecks(location.accessibility_checks))
              return (
                <li key={location.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <span className="font-medium">{location.name}</span>
                  <Badge variant={isAccessible ? 'success' : 'warning'}>{label}</Badge>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
