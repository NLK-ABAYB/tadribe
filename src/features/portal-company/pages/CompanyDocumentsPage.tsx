import { Loader2 } from 'lucide-react'
import { useAuthContext } from '@/features/auth/auth-context'
import { DocumentsCard } from '@/features/documents/components/DocumentsCard'
import { useMyCompany } from '../hooks/use-company-portal'

export function CompanyDocumentsPage() {
  const { user } = useAuthContext()
  const { data: company, isLoading } = useMyCompany(user?.id)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Documents</h1>
        <p className="text-muted-foreground">Les documents partagés par votre organisme de formation</p>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : company ? (
        <DocumentsCard filter={{ company_id: company.id }} />
      ) : (
        <p className="text-sm text-muted-foreground">Votre compte n’est rattaché à aucune entreprise.</p>
      )}
    </div>
  )
}
