import { useState } from 'react'
import { Download, Search, Upload, Users, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useContacts } from '../hooks/use-contacts'
import { CsvImportCard } from '../components/CsvImportCard'
import { exportContacts, useCsvImport } from '../hooks/use-csv'
import { CONTACT_COLUMNS } from '../lib/csv-import'
import { Breadcrumb } from '@/components/layout/Breadcrumb'

export function ContactsListPage() {
  const { data: contacts, isLoading } = useContacts()
  const [search, setSearch] = useState('')
  const [importing, setImporting] = useState(false)
  const csv = useCsvImport()

  const filtered = contacts?.filter((c) =>
    `${c.first_name} ${c.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Contacts' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Contacts</h1>
          <p className="text-muted-foreground">
            Tous les contacts de vos entreprises clientes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setImporting(true)}>
            <Upload className="mr-2 h-4 w-4" />
            Importer
          </Button>
          <Button variant="outline" onClick={exportContacts}>
            <Download className="mr-2 h-4 w-4" />
            Exporter
          </Button>
        </div>
      </div>

      {importing && (
        <CsvImportCard
          title="Importer des contacts"
          columns={CONTACT_COLUMNS}
          required={['first_name', 'last_name']}
          prepare={csv.prepareContacts}
          save={csv.saveContacts}
          onClose={() => setImporting(false)}
        />
      )}

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Rechercher un contact..."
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
          <Users className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">Aucun contact</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Ajoutez-les depuis la fiche d’une entreprise ou importez un fichier CSV
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="px-4 py-3 text-left text-sm font-medium">Nom</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Email</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Fonction</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Téléphone</th>
                <th className="px-4 py-3 text-left text-sm font-medium">Rôles</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((contact) => (
                <tr key={contact.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3 text-sm font-medium">
                    {contact.first_name} {contact.last_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {contact.email ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {contact.job_title ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">
                    {contact.phone ?? '—'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      {contact.contact_type && <Badge variant="outline" className="text-xs">{contact.contact_type}</Badge>}
                      {contact.is_active === false && <Badge variant="outline" className="text-xs">Inactif</Badge>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
