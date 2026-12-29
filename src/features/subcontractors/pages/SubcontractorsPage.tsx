import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Handshake, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { toIsoDay } from '@/lib/dates'
import { SubcontractorForm, type SubcontractorValues } from '../components/SubcontractorForm'
import { useCreateSubcontractor, useSubcontractors } from '../hooks/use-subcontractors'
import { missingItems } from '../lib/subcontractors'

export function SubcontractorsPage() {
  const { profile } = useAuthContext()
  const navigate = useNavigate()
  const { data: subcontractors, isLoading, isError } = useSubcontractors()
  const createSubcontractor = useCreateSubcontractor()
  const [adding, setAdding] = useState(false)
  const today = toIsoDay(new Date())

  async function handleCreate(values: SubcontractorValues) {
    if (!profile?.organization_id) return
    try {
      const created = await createSubcontractor.mutateAsync({ ...values, organization_id: profile.organization_id })
      toast.success('Sous-traitant ajouté')
      navigate(`/dashboard/sous-traitants/${created.id}`)
    } catch {
      toast.error('Le sous-traitant n’a pas été ajouté')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Sous-traitants' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Sous-traitants</h1>
          <p className="text-muted-foreground">Contrats, chartes et évaluations demandés par l’indicateur 27</p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un sous-traitant
        </Button>
      </div>

      {adding && (
        <Card>
          <CardContent className="pt-6">
            <SubcontractorForm
              onSubmit={handleCreate}
              onCancel={() => setAdding(false)}
              isSubmitting={createSubcontractor.isPending}
            />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les sous-traitants.</p>
      ) : !subcontractors?.length ? (
        !adding && (
          <div className="flex flex-col items-center py-12 text-center">
            <Handshake className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Aucun sous-traitant</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Ajoutez les organismes et indépendants qui animent des formations pour vous
            </p>
          </div>
        )
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {subcontractors.map((subcontractor) => {
            const missing = subcontractor.is_active ? missingItems(subcontractor, today) : []
            return (
              <li key={subcontractor.id}>
                <Link to={`/dashboard/sous-traitants/${subcontractor.id}`} className="block h-full">
                  <Card className="h-full transition-colors hover:border-primary/50">
                    <CardContent className="space-y-2 pt-6 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-base font-medium">{subcontractor.name}</p>
                        {!subcontractor.is_active ? (
                          <Badge variant="outline">Terminé</Badge>
                        ) : (
                          <Badge variant={missing.length ? 'warning' : 'success'}>
                            {missing.length ? 'À compléter' : 'En règle'}
                          </Badge>
                        )}
                      </div>
                      {!!subcontractor.specialties?.length && (
                        <p className="text-muted-foreground">{subcontractor.specialties.join(', ')}</p>
                      )}
                      {subcontractor.last_evaluation_score !== null && (
                        <p>Dernière évaluation : {subcontractor.last_evaluation_score} / 5</p>
                      )}
                      {missing.length > 0 && <p className="text-muted-foreground">{missing.join('. ')}.</p>}
                    </CardContent>
                  </Card>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
