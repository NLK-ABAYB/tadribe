import { formatRating } from '../lib/survey'

export function RatingBar({ label, rating }: { label: string; rating: number | null }) {
  return (
    <div className="space-y-1 text-sm">
      <div className="flex justify-between gap-4">
        <span>{label}</span>
        <span className="shrink-0 font-medium">{rating === null ? '—' : formatRating(rating)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${((rating ?? 0) / 5) * 100}%` }} />
      </div>
    </div>
  )
}
