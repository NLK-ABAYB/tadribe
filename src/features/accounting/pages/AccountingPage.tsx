import { useMemo, useState } from 'react'
import { Loader2, Download, FileText, Calculator, AlertTriangle, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'

import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { useOrganizationSettings } from '@/features/settings/hooks/use-settings'
import { useFECData } from '../hooks/use-fec-data'
import { buildFEC, renderFEC, fecFilename, fecTotals } from '../lib/fec'

/** Default period: last full calendar year, DGFiP's usual filing window. */
function defaultPeriod() {
  const now = new Date()
  const y = now.getUTCFullYear() - 1
  return {
    start: `${y}-01-01`,
    end: `${y}-12-31`,
  }
}

function fmtEuros(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)
}

export function AccountingPage() {
  const { profile } = useAuthContext()
  const orgId = profile?.organization_id ?? null
  const { data: organization } = useOrganizationSettings(orgId)

  const defaults = useMemo(defaultPeriod, [])
  const [start, setStart] = useState(defaults.start)
  const [end, setEnd] = useState(defaults.end)
  const [exporting, setExporting] = useState(false)

  const { data, isFetching, refetch, isSuccess } = useFECData(orgId, start, end, false)

  async function handlePreview() {
    if (new Date(start) > new Date(end)) {
      toast.error('Le début doit précéder la fin')
      return
    }
    await refetch()
  }

  const rows = useMemo(() => {
    if (!data || !organization) return null
    return buildFEC({
      invoices: data.invoices,
      invoiceLines: data.invoiceLines,
      payments: data.payments,
      companies: data.companies,
      organization: { name: organization.name, siret: organization.siret },
      period: { start, end },
    })
  }, [data, organization, start, end])

  const totals = rows ? fecTotals(rows) : null

  async function handleExport() {
    if (!rows || !organization) return
    setExporting(true)
    try {
      const text = renderFEC(rows)
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = fecFilename(organization.siret, end)
      link.click()
      URL.revokeObjectURL(url)
      toast.success('FEC exporté')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setExporting(false)
    }
  }

  const isStaffOk = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'

  if (!isStaffOk) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <FileText className="h-12 w-12 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Accès réservé aux administrateurs et gestionnaires.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Comptabilité' }]} />

      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Calculator className="h-6 w-6" />
          Export FEC (Fichier des Écritures Comptables)
        </h1>
        <p className="text-muted-foreground mt-1">
          Génération du fichier FEC exigé par l'article A47 A-1 du LPF en cas de contrôle fiscal. Journaux
          Ventes (VE) + Banque (BQ) basés sur les factures émises et leurs règlements.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Période à exporter</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="start">Début</Label>
              <Input id="start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end">Fin</Label>
              <Input id="end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
            </div>
          </div>
          <Button onClick={handlePreview} disabled={isFetching} variant="outline">
            {isFetching ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Calculator className="h-4 w-4 mr-2" />}
            Calculer l'aperçu
          </Button>
        </CardContent>
      </Card>

      {isSuccess && data && rows && totals && (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <StatCard label="Factures" value={data.invoices.length} />
            <StatCard label="Règlements" value={data.payments.length} />
            <StatCard label="Écritures FEC" value={rows.length} />
            <StatCard label={totals.isBalanced ? 'Équilibré' : 'Déséquilibré'} value={fmtEuros(totals.debit)} success={totals.isBalanced} />
          </div>

          {!totals.isBalanced && (
            <Card className="border-amber-200 bg-amber-50/50">
              <CardContent className="py-4 flex items-start gap-3 text-sm text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  Les totaux Débit ({fmtEuros(totals.debit)}) et Crédit ({fmtEuros(totals.credit)}) ne sont pas
                  équilibrés. Cette anomalie provient probablement de factures avec lignes manquantes ou de TVA
                  mal saisie. L'export reste possible, mais sera signalé par les outils de contrôle fiscal.
                </div>
              </CardContent>
            </Card>
          )}

          {totals.isBalanced && (
            <Card className="border-green-200 bg-green-50/50">
              <CardContent className="py-4 flex items-start gap-3 text-sm text-green-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600 mt-0.5" />
                Débit = Crédit = {fmtEuros(totals.debit)} — le journal est équilibré.
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Aperçu (10 premières écritures)</CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-xs">
                  {rows.length} ligne{rows.length > 1 ? 's' : ''}
                </Badge>
                <Button onClick={handleExport} disabled={exporting}>
                  {exporting ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4 mr-2" />
                  )}
                  Exporter le fichier FEC
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left border-b text-muted-foreground">
                      <th className="py-2 pr-3">Journal</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Compte</th>
                      <th className="py-2 pr-3">Libellé</th>
                      <th className="py-2 pr-3 text-right">Débit</th>
                      <th className="py-2 pr-3 text-right">Crédit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 10).map((r, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-1.5 pr-3 font-mono">{r.JournalCode}</td>
                        <td className="py-1.5 pr-3 font-mono">{r.EcritureDate}</td>
                        <td className="py-1.5 pr-3 font-mono">{r.CompteNum}</td>
                        <td className="py-1.5 pr-3 truncate max-w-[280px]">{r.EcritureLib}</td>
                        <td className="py-1.5 pr-3 font-mono text-right">{r.Debit}</td>
                        <td className="py-1.5 pr-3 font-mono text-right">{r.Credit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {rows.length > 10 && (
                <p className="text-xs text-muted-foreground mt-3">
                  … et {rows.length - 10} autres lignes dans le fichier exporté.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <div className="text-xs text-muted-foreground border-t pt-4 space-y-1.5">
        <p>
          <span className="font-semibold">Rappel légal :</span> le FEC doit être tenu à disposition de
          l'administration fiscale en cas de contrôle. Format imposé par l'article A47 A-1 du Livre des
          procédures fiscales : 18 colonnes, séparateur pipe (<code className="font-mono">|</code>), UTF-8.
        </p>
        <p>
          <span className="font-semibold">Comptes utilisés :</span> 411 (Clients), 512 (Banque), 706
          (Prestations de services), 44571 (TVA collectée). L'auxiliaire client (compte 411XXXXX) est dérivé
          du SIREN de l'entreprise cliente.
        </p>
      </div>
    </div>
  )
}

function StatCard({ label, value, success }: { label: string; value: string | number; success?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
        <p
          className={`text-2xl font-bold mt-1 ${
            success === true ? 'text-green-600' : success === false ? 'text-amber-600' : ''
          }`}
        >
          {value}
        </p>
      </CardContent>
    </Card>
  )
}
