import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDay } from '@/lib/dates'
import { useTeachingReviews } from '../hooks/use-teaching-reviews'

/** Sur la fiche session : ce que les apprenants pensent des cours, tel que l'équipe l'a partagé. */
export function SharedReviewsCard({ sessionId }: { sessionId: string }) {
  const { data: reviews } = useTeachingReviews(sessionId)
  if (!reviews?.length) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Évaluation des enseignements</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y text-sm">
          {reviews.map((review) => (
            <li key={review.id} className="space-y-1 py-3 first:pt-0 last:pb-0">
              <p className="text-muted-foreground">Partagée le {formatDay(review.shared_on)} avec {review.participants}</p>
              <p className="whitespace-pre-wrap">{review.summary}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
