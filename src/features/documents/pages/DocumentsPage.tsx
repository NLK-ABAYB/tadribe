import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderOpen, Loader2, Plus, Search } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DOCUMENT_TYPES } from '@/lib/constants'
import { useAuthContext } from '@/features/auth/auth-context'
import { DocumentRow } from '../components/DocumentRow'
import { DocumentUploadForm } from '../components/DocumentUploadForm'
import { useDocuments, type DocumentWithLinks } from '../hooks/use-documents'

function linksOf(document: DocumentWithLinks): { to: string; label: string }[] {
  const { sessions, beneficiaries, companies, trainers, subcontractors } = document
  return [
    sessions && {
      to: `/dashboard/sessions/${document.session_id}`,
      label: sessions.code ?? sessions.formations?.title ?? 'Session',
    },
    beneficiaries && {
      to: `/dashboard/beneficiaires/${document.beneficiary_id}`,
      label: `${beneficiaries.first_name} ${beneficiaries.last_name}`,
    },
    companies && { to: `/dashboard/entreprises/${document.company_id}`, label: companies.name },
    subcontractors && {
      to: `/dashboard/sous-traitants/${document.subcontractor_id}`,
      label: subcontractors.name,
    },
    trainers && {
      to: `/dashboard/formateurs/${document.trainer_id}`,
      label: `${trainers.first_name} ${trainers.last_name}`,
    },
    document.funding_dossier_id && {
      to: `/dashboard/financements/${document.funding_dossier_id}`,
      label: 'Dossier de financement',
    },
  ].filter((link) => !!link)
}

export function DocumentsPage() {
  const { role } = useAuthContext()
  const { data: documents, isLoading, isError } = useDocuments()
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [adding, setAdding] = useState(false)

  const query = search.trim().toLowerCase()
  const visible = (documents ?? []).filter(
    (document) =>
      (!type || document.document_type === type) &&
      (!query ||
        [document.title, ...linksOf(document).map((link) => link.label)].some((text) =>
          text.toLowerCase().includes(query),
        )),
  )

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Documents' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">Tous les fichiers de votre organisme et leurs rattachements</p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un document
        </Button>
      </div>

      {adding && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Ce document sera commun à l’organisme. Pour le rattacher à une session, un bénéficiaire, une entreprise ou un
            formateur, ajoutez-le depuis sa fiche.
          </p>
          <DocumentUploadForm onDone={() => setAdding(false)} />
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Rechercher un titre, une personne, une session"
            aria-label="Rechercher un document"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Select
          className="sm:w-64"
          aria-label="Filtrer par type"
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Tous les types</option>
          {Object.entries(DOCUMENT_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les documents.</p>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <FolderOpen className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">{documents?.length ? 'Aucun résultat' : 'Aucun document'}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {documents?.length
              ? 'Modifiez votre recherche ou le type choisi'
              : 'Ajoutez ici votre règlement intérieur ou votre livret d’accueil'}
          </p>
        </div>
      ) : (
        <Card>
          <CardContent className="py-2">
            <ul className="divide-y">
              {visible.map((document) => (
                <DocumentRow key={document.id} document={document} canDelete={role.isAdmin}>
                  {linksOf(document).map((link) => (
                    <Link key={link.to} to={link.to} className="text-primary hover:underline">
                      {link.label}
                    </Link>
                  ))}
                </DocumentRow>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
