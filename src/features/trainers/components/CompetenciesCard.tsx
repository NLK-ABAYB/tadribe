import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { useFormations } from '@/features/catalogue/hooks/use-formations'
import { formatDay } from '@/lib/dates'
import { useSaveCompetency, useTrainerCompetencies } from '../hooks/use-trainers'

export function CompetenciesCard({ trainerId }: { trainerId: string }) {
  const { profile, role } = useAuthContext()
  const { data: competencies, isError } = useTrainerCompetencies(trainerId)
  const { data: formations } = useFormations()
  const saveCompetency = useSaveCompetency()
  const [formationId, setFormationId] = useState('')

  const available = formations?.filter((f) => f.is_active !== false && !competencies?.some((c) => c.formation_id === f.id))

  async function save(formation: string, validated: boolean) {
    try {
      await saveCompetency.mutateAsync({
        trainer_id: trainerId,
        formation_id: formation,
        validated,
        validated_by: validated ? profile?.id ?? null : null,
        validated_at: validated ? new Date().toISOString() : null,
      })
      setFormationId('')
    } catch {
      toast.error('La compétence n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Compétences validées (Ind. 21)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger les compétences.</p>
        ) : !competencies?.length ? (
          <p className="text-sm text-muted-foreground">Ajoutez les formations que cette personne peut animer.</p>
        ) : (
          <ul className="divide-y text-sm">
            {competencies.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="min-w-0 flex-1">{c.formations?.title ?? 'Formation'}</span>
                <Badge variant={c.validated ? 'success' : 'outline'}>
                  {c.validated ? `Validée${c.validated_at ? ` le ${formatDay(c.validated_at)}` : ''}` : 'À vérifier'}
                </Badge>
                {role.isStaff && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saveCompetency.isPending}
                    onClick={() => save(c.formation_id, !c.validated)}
                  >
                    {c.validated ? 'Retirer' : 'Valider'}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
        {role.isStaff && !!available?.length && competencies && (
          <div className="space-y-2">
            <Label htmlFor="competency-formation">Ajouter une formation</Label>
            <div className="flex gap-2">
              <Select id="competency-formation" value={formationId} onChange={(e) => setFormationId(e.target.value)}>
                <option value="">Choisir…</option>
                {available.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
              </Select>
              <Button variant="outline" disabled={!formationId || saveCompetency.isPending} onClick={() => save(formationId, false)}>
                Ajouter
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
