import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Plus, Building2, Upload, Search, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useCompanies, useCreateCompany } from '../hooks/use-companies'
import { useAssignOpcos, useOpcos } from '../hooks/use-opcos'
import { opcosToAssign } from '../lib/opco'
import { useAuthContext } from '@/features/auth/auth-context'
import { CompanyForm } from '../components/CompanyForm'
import { CsvImportCard } from '../components/CsvImportCard'
import { exportCompanies, useCsvImport } from '../hooks/use-csv'
import { COMPANY_COLUMNS } from '../lib/csv-import'
import { Breadcrumb } from '@/components/layout/Breadcrumb'

export function CompaniesListPage() {
  const { profile } = useAuthContext()
  const { data: companies, isLoading } = useCompanies()
  const createCompany = useCreateCompany()
  const [showForm, setShowForm] = useState(false)
  const [search, setSearch] = useState('')
  const [importing, setImporting] = useState(false)
  const csv = useCsvImport()
  const { data: opcos } = useOpcos()
  const assignOpcos = useAssignOpcos()
  const toAssign = opcosToAssign(companies ?? [], opcos)
  const assignable = [...toAssign.values()].flat().length

  async function handleAssignOpcos() {
    try {
      await assignOpcos.mutateAsync(toAssign)
      toast.success(assignable > 1 ? `OPCO renseigné pour ${assignable} entreprises` : 'OPCO renseigné')
    } catch {
      toast.error('Les OPCO n’ont pas tous pu être enregistrés')
    }
  }

  const filtered = companies?.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.siret?.includes(search)
  )

  async function handleCreate(data: Record<string, unknown>) {
    if (!profile?.organization_id) return
    try {
      await createCompany.mutateAsync({
        ...data,
        organization_id: profile.organization_id,
      } as Parameters<typeof createCompany.mutateAsync>[0])
      toast.success('Entreprise créée')
      setShowForm(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Entreprises' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Entreprises</h1>
          <p className="text-muted-foreground">
            Gérez vos entreprises clientes et leurs contacts
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setImporting(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Importer
          </Button>
          <Button variant="outline" onClick={exportCompanies}>
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
          <Button onClick={() => setShowForm(!showForm)}>
            <Plus className="mr-2 h-4 w-4" />
            Nouvelle entreprise
          </Button>
        </div>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nouvelle entreprise</CardTitle>
          </CardHeader>
          <CardContent>
            <CompanyForm
              onSubmit={handleCreate}
              isSubmitting={createCompany.isPending}
            />
          </CardContent>
        </Card>
      )}

      {importing && (
        <CsvImportCard
          title="Importer des entreprises"
          columns={COMPANY_COLUMNS}
          required={['name']}
          prepare={csv.prepareCompanies}
          save={csv.saveCompanies}
          onClose={() => setImporting(false)}
        />
      )}

      {assignable > 0 && (
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-3 pt-6 text-sm sm:flex-row sm:items-center">
            <p>
              {assignable > 1
                ? `${assignable} entreprises n’ont pas d’OPCO, mais leur convention collective permet de le connaître.`
                : 'Une entreprise n’a pas d’OPCO, mais sa convention collective permet de le connaître.'}
            </p>
            <Button variant="outline" onClick={handleAssignOpcos} disabled={assignOpcos.isPending}>
              {assignOpcos.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Renseigner {assignable > 1 ? 'les OPCO' : 'l’OPCO'}
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher par nom ou SIRET..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : !filtered?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">Aucune entreprise</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {search ? 'Aucun résultat pour cette recherche' : 'Commencez par ajouter une entreprise'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((company) => (
            <Link key={company.id} to={`/dashboard/entreprises/${company.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{company.name}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-1 text-sm text-muted-foreground">
                    {company.siret && <p>SIRET: {company.siret}</p>}
                    {company.email && <p>{company.email}</p>}
                    {company.naf_code && <p>NAF: {company.naf_code}</p>}
                    {company.opco_id && <p>OPCO : {opcos?.find((o) => o.id === company.opco_id)?.name}</p>}
                  </div>
                  <div className="mt-3 flex gap-2">
                    {company.is_client && (
                      <Badge variant="secondary">Client</Badge>
                    )}
                    {company.is_prospect && (
                      <Badge variant="outline">Prospect</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
