import { FileText, Loader2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { DocumentRow } from '@/features/documents/components/DocumentRow'
import { useMyBeneficiaryProfile, useMyDocuments } from '../hooks/use-my-enrollments'

export function LearnerDocumentsPage() {
  const { user } = useAuthContext()
  const { data: beneficiary, isLoading: benefLoading } = useMyBeneficiaryProfile(user?.id)
  const { data: documents, isLoading: docsLoading } = useMyDocuments(beneficiary?.id)

  if (benefLoading || docsLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Mes documents</h1>
        <p className="text-muted-foreground">Conventions, livrets et documents de formation</p>
      </div>

      {!documents?.length ? (
        <div className="flex flex-col items-center py-12 text-center">
          <FileText className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucun document</h2>
          <p className="mt-1 text-sm text-muted-foreground">Vos documents de formation apparaîtront ici</p>
        </div>
      ) : (
        <Card>
          <CardContent className="py-2">
            <ul className="divide-y">
              {documents.map((document) => (
                <DocumentRow key={document.id} document={document} />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
