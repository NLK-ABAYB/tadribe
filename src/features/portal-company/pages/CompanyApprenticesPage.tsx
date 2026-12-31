import { Loader2, Repeat } from 'lucide-react'
import { AlternanceCard } from '@/features/alternance/AlternanceCard'
import { LogbookCard } from '@/features/apprenticeship/components/LogbookCard'
import { VisitsCard } from '@/features/apprenticeship/components/VisitsCard'
import { useAuthContext } from '@/features/auth/auth-context'
import { useCompanyEnrollments, useMyCompany } from '../hooks/use-company-portal'

export function CompanyApprenticesPage() {
  const { user } = useAuthContext()
  const { data: company, isLoading: companyLoading } = useMyCompany(user?.id)
  const { data: enrollments, isLoading } = useCompanyEnrollments(company?.id)
  const apprentices = (enrollments ?? []).filter(
    (e) => e.beneficiaries?.is_apprentice && ['confirme', 'en_formation', 'termine'].includes(e.status ?? ''),
  )

  if (isLoading || companyLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Apprentis</h1>
        <p className="text-muted-foreground">Suivez vos apprentis avec le centre de formation et donnez votre avis</p>
      </div>
      {apprentices.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <Repeat className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucun apprenti</h2>
          <p className="mt-1 text-sm text-muted-foreground">Les apprentis de votre entreprise apparaîtront ici.</p>
        </div>
      ) : (
        apprentices.map((e) => (
          <section key={e.id} className="space-y-4">
            <h2 className="text-xl font-semibold">
              {e.beneficiaries!.first_name} {e.beneficiaries!.last_name}
              <span className="block text-sm font-normal text-muted-foreground">{e.sessions?.formations?.title}</span>
            </h2>
            {e.sessions && <AlternanceCard session={e.sessions} formation={e.sessions.formations?.title ?? 'Formation'} />}
            <LogbookCard enrollmentId={e.id} title="Livret d’apprentissage" />
            <VisitsCard enrollmentId={e.id} />
          </section>
        ))
      )}
    </div>
  )
}
