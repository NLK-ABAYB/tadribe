import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useFormations } from '@/features/catalogue/hooks/use-formations'
import { useAllCompetencies } from '@/features/trainers/hooks/use-trainers'

export function CoverageCard() {
  const { data: formations, isError: formationsFailed } = useFormations()
  const { data: competencies, isError: competenciesFailed } = useAllCompetencies()
  const active = formations?.filter((f) => f.is_active !== false)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Qui peut animer quoi (Ind. 21)</CardTitle>
      </CardHeader>
      <CardContent>
        {formationsFailed || competenciesFailed ? (
          <p className="text-sm text-destructive">Impossible de charger les compétences.</p>
        ) : !active || !competencies ? (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        ) : active.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune formation active au catalogue.</p>
        ) : (
          <ul className="divide-y text-sm">
            {active.map((formation) => {
              const trainers = competencies
                .filter((c) => c.formation_id === formation.id && c.validated)
                .flatMap((c) => (c.trainers && c.trainers.is_active !== false ? [c.trainers] : []))
              return (
                <li key={formation.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="min-w-0 flex-1 font-medium">{formation.title}</span>
                  <span className="flex flex-wrap gap-2">
                    {trainers.length === 0 ? (
                      <Badge variant="warning">Aucun formateur validé</Badge>
                    ) : (
                      trainers.map((t) => (
                        <Link key={t.id} to={`/dashboard/formateurs/${t.id}`} className="text-primary hover:underline">
                          {t.first_name} {t.last_name}
                        </Link>
                      ))
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
