import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import type { Enums } from '@/types/supabase'
import { useDocuments, type DocumentLink } from '../hooks/use-documents'
import { DocumentRow } from './DocumentRow'
import { DocumentUploadForm } from './DocumentUploadForm'

interface DocumentsCardProps {
  /** Documents to list. */
  filter: DocumentLink
  /** Extra links saved with a new document, on top of `filter`. */
  link?: DocumentLink
  defaultType?: Enums<'document_type'>
  /** Says who else can read these documents. */
  hint?: string
}

export function DocumentsCard({ filter, link, defaultType, hint }: DocumentsCardProps) {
  const { role } = useAuthContext()
  const { data: documents, isLoading, isError } = useDocuments(filter)
  const [adding, setAdding] = useState(false)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Documents</CardTitle>
        {role.isStaff && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {role.isStaff && hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        {adding && (
          <DocumentUploadForm link={{ ...link, ...filter }} defaultType={defaultType} onDone={() => setAdding(false)} />
        )}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les documents.</p>
        ) : !documents?.length ? (
          <p className="text-sm text-muted-foreground">Aucun document</p>
        ) : (
          <ul className="divide-y">
            {documents.map((document) => (
              <DocumentRow key={document.id} document={document} canDelete={role.isAdmin} />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
