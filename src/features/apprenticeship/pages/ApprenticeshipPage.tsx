import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Repeat, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { formatDay, toIsoDay } from '@/lib/dates'
import { useApprentices } from '../hooks/use-apprenticeship'
import { missingSteps } from '../lib/apprenticeship'

export function ApprenticeshipPage() {
  const { data: apprentices, isLoading, isError } = useApprentices()
  const [search, setSearch] = useState('')
  const today = toIsoDay(new Date())

  const rows = (apprentices ?? [])
    .map((a) => ({
      ...a,
      name: `${a.beneficiaries.first_name} ${a.beneficiaries.last_name}`,
      missing: missingSteps(a, today),
      nextVisit: a.apprentice_visits.map((v) => v.visit_date).filter((d) => d > today).sort()[0],
    }))
    .filter((a) =>
      `${a.name} ${a.companies?.name ?? ''} ${a.sessions?.formations?.title ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .sort((a, b) => b.missing.length - a.missing.length || a.name.localeCompare(b.name, 'fr'))

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Apprentissage' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Apprentissage</h1>
        <p className="text-muted-foreground">Livret, visites et informations d’arrivée de chaque apprenti</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Impossible de charger les apprentis.</p>
      ) : !apprentices?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Repeat className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucun apprenti en cours</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Cochez « Apprenti » sur la fiche d’un bénéficiaire. Il apparaît ici dès que son inscription est confirmée.
          </p>
        </div>
      ) : (
        <>
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              aria-label="Rechercher un apprenti"
              placeholder="Nom, entreprise ou formation"
              className="pl-9"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y">
                {rows.map((a) => (
                  <li key={a.id}>
                    <Link to={`/dashboard/inscriptions/${a.id}`} className="block space-y-2 px-6 py-4 hover:bg-accent/40">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="font-medium">{a.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {a.nextVisit ? `Prochaine visite le ${formatDay(a.nextVisit)}` : ''}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {[a.sessions?.formations?.title, a.companies?.name].filter(Boolean).join(', ') || 'Formation non précisée'}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {a.missing.length ? (
                          a.missing.map((step) => <Badge key={step} variant="warning">{step}</Badge>)
                        ) : (
                          <Badge variant="success">Suivi à jour</Badge>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
              {rows.length === 0 && <p className="p-6 text-sm text-muted-foreground">Aucun résultat</p>}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
