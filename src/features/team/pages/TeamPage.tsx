import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useAuthContext } from '@/features/auth/auth-context'
import { useTeamMembers } from '@/features/settings/hooks/use-settings'
import { STAFF_ROLES, type UserRole } from '@/lib/constants'
import { CoverageCard } from '../components/CoverageCard'
import { InterviewsCard } from '../components/InterviewsCard'
import { TrainingCard } from '../components/TrainingCard'

export function TeamPage() {
  const { profile } = useAuthContext()
  const { data: profiles } = useTeamMembers(profile?.organization_id)
  const members = (profiles ?? []).filter((p) => STAFF_ROLES.includes(p.role as UserRole) || p.role === 'formateur')
  const isAdmin = profile?.role === 'admin_of'

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Compétences de l’équipe' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Compétences de l’équipe</h1>
        <p className="text-muted-foreground">Le développement des compétences de vos collaborateurs et formateurs (Ind. 21 et 22)</p>
      </div>
      <TrainingCard members={members} canEdit={isAdmin || profile?.role === 'gestionnaire'} />
      <InterviewsCard members={members} canEdit={isAdmin} />
      <CoverageCard />
    </div>
  )
}
