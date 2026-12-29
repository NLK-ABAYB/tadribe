import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { useResources } from '../hooks/use-resources'
import { ResourceForm } from './ResourceForm'
import { ResourceList } from './ResourceList'

/** Resources of one formation. Learners only receive the shared ones. */
export function ResourcesCard({ formationId }: { formationId: string }) {
  const { role } = useAuthContext()
  const { data: resources, isError } = useResources(formationId)
  const [adding, setAdding] = useState(false)

  if (!role.isStaff && !resources?.length) return null

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Ressources pédagogiques{role.isStaff && ' (Ind. 19)'}</CardTitle>
        {role.isStaff && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && <ResourceForm formationId={formationId} onDone={() => setAdding(false)} />}
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger les ressources.</p>
        ) : resources?.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune ressource</p>
        ) : (
          resources && <ResourceList resources={resources} formationId={formationId} />
        )}
      </CardContent>
    </Card>
  )
}
