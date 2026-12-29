import { useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { ResourceForm } from '../components/ResourceForm'
import { ResourceList } from '../components/ResourceList'
import { useResources } from '../hooks/use-resources'

export function ResourcesPage() {
  const { role } = useAuthContext()
  const { data: resources, isError } = useResources()
  const [adding, setAdding] = useState(false)
  const [search, setSearch] = useState('')
  const [formationId, setFormationId] = useState('')

  const formations = new Map(
    resources?.flatMap((r) => (r.formation_id && r.formations ? [[r.formation_id, r.formations.title]] : [])),
  )
  const query = search.trim().toLowerCase()
  const visible = resources?.filter(
    (r) => (!formationId || r.formation_id === formationId) && r.title.toLowerCase().includes(query),
  )

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Ressources pédagogiques' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Ressources pédagogiques</h1>
          <p className="text-muted-foreground">Supports, exercices et liens de vos formations (Ind. 19)</p>
        </div>
        {role.isStaff && !adding && (
          <Button onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter une ressource
          </Button>
        )}
      </div>
      {adding && <ResourceForm onDone={() => setAdding(false)} />}
      {isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les ressources.</p>
      ) : !resources || !visible ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : resources.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">Aucune ressource pour le moment.</p>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Rechercher une ressource"
                placeholder="Rechercher"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              aria-label="Filtrer par formation"
              className="sm:w-72"
              value={formationId}
              onChange={(e) => setFormationId(e.target.value)}
            >
              <option value="">Toutes les formations</option>
              {[...formations].map(([id, title]) => <option key={id} value={id}>{title}</option>)}
            </Select>
          </div>
          {visible.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">Aucun résultat</p>
          ) : (
            <Card>
              <CardContent className="py-2">
                <ResourceList resources={visible} />
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
