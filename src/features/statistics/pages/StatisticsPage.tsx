import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { formatRating, trainerQuestions } from '@/features/evaluations/lib/survey'
import { MonthlyRevenue } from '../components/MonthlyRevenue'
import { RankingCard } from '../components/RankingCard'
import { useStatInvoices, useStatOpportunities, useStatSurveys } from '../hooks/use-statistics'
import {
  issued,
  revenue,
  revenueByClient,
  revenueByFormation,
  revenueByFunder,
  revenueByMonth,
  salesStats,
  satisfactionBy,
} from '../lib/statistics'

const euros = (value: number) =>
  value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

const THIS_YEAR = new Date().getFullYear()

export function StatisticsPage() {
  const [year, setYear] = useState(THIS_YEAR)
  const invoicesQuery = useStatInvoices(year)
  const opportunitiesQuery = useStatOpportunities()
  const surveysQuery = useStatSurveys()

  const invoices = issued(invoicesQuery.data ?? [], year)
  const sales = salesStats(opportunitiesQuery.data ?? [], year)
  const surveys = surveysQuery.data ?? []
  const queries = [invoicesQuery, opportunitiesQuery, surveysQuery]

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Statistiques' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Statistiques</h1>
          <p className="text-muted-foreground">Chiffre d’affaires, activité commerciale et satisfaction</p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="stats-year">Année</Label>
          <Select id="stats-year" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Array.from({ length: 5 }, (_, i) => THIS_YEAR - i).map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
      </div>

      {queries.some((q) => q.isError) ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les statistiques. Rechargez la page pour réessayer.</p>
      ) : queries.some((q) => q.isLoading) ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Chiffre d’affaires facturé</CardTitle>
              <p className="text-3xl font-semibold">{euros(revenue(invoices))}</p>
              <p className="text-sm text-muted-foreground">Hors taxes en {year}, avoirs déduits, brouillons exclus</p>
            </CardHeader>
            <CardContent>
              {invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune facture émise en {year}.</p>
              ) : (
                <MonthlyRevenue values={revenueByMonth(invoices)} />
              )}
            </CardContent>
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-3">
            <RankingCard title="Par formation" rows={revenueByFormation(invoices)} format={euros} empty="Aucune facture sur cette période." />
            <RankingCard title="Par client" rows={revenueByClient(invoices)} format={euros} empty="Aucune facture sur cette période." />
            <RankingCard title="Par financeur" rows={revenueByFunder(invoices)} format={euros} empty="Aucune facture sur cette période." />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Activité commerciale</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-6 sm:grid-cols-3">
                <Figure
                  label="Chiffre d’affaires prévisionnel"
                  value={euros(sales.forecast)}
                  hint="Opportunités en cours, pondérées par leur probabilité"
                />
                <Figure
                  label="Opportunités en cours"
                  value={euros(sales.openAmount)}
                  hint={`${sales.openCount} opportunité${sales.openCount > 1 ? 's' : ''}`}
                />
                <Figure
                  label="Taux de conversion"
                  value={sales.closed ? `${Math.round((sales.won / sales.closed) * 100)} %` : '—'}
                  hint={`${sales.won} gagnée${sales.won > 1 ? 's' : ''} sur ${sales.closed} conclue${sales.closed > 1 ? 's' : ''}, créées en ${year}`}
                />
              </dl>
            </CardContent>
          </Card>

          <div className="grid items-start gap-6 lg:grid-cols-2">
            <RankingCard
              title="Satisfaction par formation"
              rows={satisfactionBy(surveys, year, (s) => s.formations?.title ?? null)}
              format={formatRating}
              max={5}
              empty={`Aucun avis sur les sessions terminées en ${year}.`}
            />
            <RankingCard
              title="Note des formateurs"
              rows={satisfactionBy(surveys, year, (s) => s.trainers && `${s.trainers.first_name} ${s.trainers.last_name}`, trainerQuestions)}
              format={formatRating}
              max={5}
              empty={`Aucun avis sur les sessions terminées en ${year}.`}
            />
          </div>
        </>
      )}
    </div>
  )
}

function Figure({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold">{value}</dd>
      <dd className="text-sm text-muted-foreground">{hint}</dd>
    </div>
  )
}
