import { Link } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ActionsCard } from '@/features/support/ActionsCard'
import { toIsoDay } from '@/lib/dates'
import { dueMilestone, insertionByFormation } from './insertion'
import { useOutcomeBoard } from './use-insertion'

export function InsertionPage() {
  const { data, isLoading, isError } = useOutcomeBoard()
  const today = toIsoDay(new Date())
  const rows = data ?? []

  // Une formation courte ne vise pas l'insertion : on relance après un apprentissage ou une certification.
  const due = rows.flatMap((row) => {
    const formation = row.sessions?.formations
    if (!row.beneficiaries?.is_apprentice && formation?.category !== 'cfa' && !formation?.certification_id) return []
    const end = row.completion_date ?? row.sessions?.end_date
    const months = end ? dueMilestone(end, row.outcome_followups, today) : null
    return months ? [{ ...row, months }] : []
  })
  const results = insertionByFormation(
    rows.map((r) => ({ formation: r.sessions?.formations?.title ?? 'Formation non précisée', followups: r.outcome_followups })),
  )

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Insertion' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Insertion</h1>
        <p className="text-muted-foreground">Ce que deviennent les personnes après leur formation</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Impossible de charger le suivi.</p>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">À contacter</CardTitle>
            </CardHeader>
            <CardContent className={due.length ? 'p-0 pb-3' : undefined}>
              {due.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Personne à contacter. Les apprentis et les candidats à une certification apparaissent ici 3, 6 et 12 mois
                  après la fin de leur parcours.
                </p>
              ) : (
                <ul className="divide-y">
                  {due.map((row) => (
                    <li key={row.id}>
                      <Link
                        to={`/dashboard/inscriptions/${row.id}`}
                        className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-sm hover:bg-accent/40"
                      >
                        <span>
                          <span className="block font-medium">
                            {row.beneficiaries?.first_name} {row.beneficiaries?.last_name}
                          </span>
                          <span className="text-muted-foreground">
                            {[row.sessions?.formations?.title, row.beneficiaries?.phone ?? row.beneficiaries?.email]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        </span>
                        <span className="text-muted-foreground">Suivi à {row.months} mois</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Résultats par formation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {results.length === 0 ? (
                <p className="text-muted-foreground">
                  Les résultats s’affichent dès que vous notez une situation sur une inscription terminée.
                </p>
              ) : (
                <>
                  <ul className="divide-y">
                    {results.map((r) => (
                      <li key={r.formation} className="flex items-center justify-between gap-4 py-3">
                        <div>
                          <p className="font-medium">{r.formation}</p>
                          <p className="text-muted-foreground">
                            {r.positive} sur {r.answered} réponse{r.answered > 1 ? 's' : ''}
                            {r.silent > 0 && `, ${r.silent} sans réponse`}
                          </p>
                        </div>
                        <span className="font-display text-2xl font-semibold">{r.rate === null ? '—' : `${r.rate} %`}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-muted-foreground">
                    Part des personnes en emploi, en alternance ou en études parmi celles qui ont répondu, d’après leur dernière
                    situation connue. Reportez ce taux sur la fiche formation si vous le publiez, avec le nombre de réponses.
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <ActionsCard kind="insertion" />
    </div>
  )
}
