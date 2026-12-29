import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FUNDING_TYPES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { FundingDossierWithRelations } from '../hooks/use-funding'
import { byFunder, toFile } from '../lib/funding'

const euros = (value: number) =>
  value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export function FundingOverview({ dossiers }: { dossiers: FundingDossierWithRelations[] }) {
  const due = toFile(dossiers, toIsoDay(new Date()))
  const funders = byFunder(dossiers)

  return (
    <>
      {due.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">À déposer sous 14 jours</CardTitle>
            <p className="text-sm text-muted-foreground">
              Dossiers encore en brouillon. Sans date limite saisie, c’est le début de la session qui compte.
            </p>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {due.map(({ dossier, deadline, isLate }) => (
                <li key={dossier.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                  <Link to={`/dashboard/financements/${dossier.id}`} className="font-medium text-primary hover:underline">
                    {[
                      dossier.funder_name || FUNDING_TYPES[dossier.funding_type],
                      dossier.beneficiaries && `${dossier.beneficiaries.first_name} ${dossier.beneficiaries.last_name}`,
                    ].filter(Boolean).join(', ')}
                  </Link>
                  <Badge variant={isLate ? 'destructive' : 'warning'}>
                    {isLate ? 'En retard depuis le' : 'Avant le'} {formatDay(deadline)}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      {funders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Par financeur</CardTitle>
            <p className="text-sm text-muted-foreground">Dossiers refusés et annulés exclus des montants</p>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Financeur</th>
                  <th className="py-2 pr-4 text-right font-medium">Reste à recevoir</th>
                  <th className="py-2 pr-4 text-right font-medium">Total accordé</th>
                  <th className="py-2 pr-4 text-right font-medium">Total reçu</th>
                  <th className="py-2 pr-4 text-right font-medium">Dossiers</th>
                  <th className="py-2 text-right font-medium">Délai de réponse</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {funders.map((funder) => (
                  <tr key={funder.label} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-medium">{funder.label}</td>
                    <td className="whitespace-nowrap py-2 pr-4 text-right font-medium">{euros(funder.outstanding)}</td>
                    <td className="whitespace-nowrap py-2 pr-4 text-right">{euros(funder.granted)}</td>
                    <td className="whitespace-nowrap py-2 pr-4 text-right">{euros(funder.paid)}</td>
                    <td className="py-2 pr-4 text-right">{funder.count}</td>
                    <td className="whitespace-nowrap py-2 text-right">
                      {funder.decisionDays === null ? '—' : `${funder.decisionDays} j en moyenne`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </>
  )
}
