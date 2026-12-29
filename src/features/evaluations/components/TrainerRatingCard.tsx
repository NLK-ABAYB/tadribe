import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDay } from '@/lib/dates'
import { useTrainerSurveys } from '../hooks/use-evaluations'
import { formatRating, trainerResults } from '../lib/survey'
import { RatingBar } from './RatingBar'

export function TrainerRatingCard({ trainerId }: { trainerId: string }) {
  const { data: surveys, isError } = useTrainerSurveys(trainerId)
  const results = surveys && trainerResults(surveys)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Avis des stagiaires</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger les avis.</p>
        ) : !results ? null : results.rating === null ? (
          <p className="text-sm text-muted-foreground">
            Aucun avis pour le moment. La note vient des questions sur le formateur dans les enquêtes de satisfaction.
          </p>
        ) : (
          <>
            <p>
              <span className="text-2xl font-semibold">{formatRating(results.rating)}</span>
              <span className="ml-2 text-sm text-muted-foreground">sur {results.responses} avis</span>
            </p>
            <div className="space-y-3">
              {results.questions.map((q) => <RatingBar key={q.text} label={q.text} rating={q.rating} />)}
            </div>
            <ul className="divide-y border-t text-sm">
              {results.sessions.map(({ survey, rating, responses }) => (
                <li key={survey.id} className="flex items-baseline justify-between gap-4 py-2">
                  <Link to={`/dashboard/evaluations/${survey.id}`} className="min-w-0 text-primary hover:underline">
                    {survey.sessions?.formations?.title ?? survey.title}
                    {survey.sessions && `, ${formatDay(survey.sessions.start_date)}`}
                  </Link>
                  <span className="shrink-0 text-muted-foreground">{formatRating(rating)}, {responses} avis</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}
