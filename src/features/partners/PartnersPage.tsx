import { useState } from 'react'
import { Loader2, Network, Plus } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PartnerForm } from './PartnerForm'
import { PartnerRow } from './PartnerRow'
import { useHostCompanies, usePartnerships, type Partnership } from './use-partners'

export function PartnersPage() {
  const { data: partners, isLoading, isError } = usePartnerships()
  const { data: hosts } = useHostCompanies()
  const [draft, setDraft] = useState<Partial<Partnership> | null>(null)
  const takenCompanies = partners?.flatMap((p) => p.company_id ?? []) ?? []
  const suggestions = partners && hosts ? hosts.filter((c) => !takenCompanies.includes(c.id)) : []
  const sorted = [...(partners ?? [])].sort((a, b) => Number(b.is_active) - Number(a.is_active))

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Partenaires' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Partenaires</h1>
          <p className="text-muted-foreground">
            Entreprises d’accueil et acteurs qui vous aident à construire vos formations (Ind. 28)
          </p>
        </div>
        {!draft && (
          <Button onClick={() => setDraft({})}>
            <Plus className="mr-2 h-4 w-4" />
            Nouveau partenaire
          </Button>
        )}
      </div>

      {draft && (
        <PartnerForm key={draft.company_id ?? 'new'} initial={draft} takenCompanies={takenCompanies} onDone={() => setDraft(null)} />
      )}

      {!draft && suggestions.length > 0 && (
        <Card>
          <CardContent className="space-y-3 pt-6">
            <p className="text-sm font-medium">Ces entreprises accueillent vos apprentis. Les ajouter à vos partenaires ?</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((company) => (
                <Button
                  key={company.id} size="sm" variant="outline"
                  onClick={() => setDraft({ company_id: company.id, name: company.name, kind: 'entreprise', contributions: ['accueil'] })}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {company.name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Impossible de charger les partenaires.</p>
      ) : sorted.length ? (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {sorted.map((partner) => <PartnerRow key={partner.id} partner={partner} takenCompanies={takenCompanies} />)}
            </ul>
          </CardContent>
        </Card>
      ) : (
        !draft && (
          <div className="flex flex-col items-center py-12 text-center">
            <Network className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Aucun partenaire</h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Enregistrez les entreprises qui accueillent vos apprentis ou stagiaires, puis notez vos échanges.
            </p>
          </div>
        )
      )}
    </div>
  )
}
