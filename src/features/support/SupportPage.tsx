import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { useAuthContext } from '@/features/auth/auth-context'
import { ActionsCard } from './ActionsCard'
import { CasesCard } from './CasesCard'

export function SupportPage() {
  const { profile } = useAuthContext()
  const managesCases = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Accompagnement' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Accompagnement</h1>
        <p className="text-muted-foreground">Aider les apprentis pendant leur parcours et réagir vite en cas de difficulté</p>
      </div>
      {managesCases && <CasesCard />}
      <ActionsCard kind="accompagnement" />
    </div>
  )
}
