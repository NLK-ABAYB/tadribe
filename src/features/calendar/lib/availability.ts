import { addDays, daysBetween } from '@/lib/dates'
import { runsOn, type PlannedSession } from './planning'

export interface Unavailability {
  trainer_id: string
  start_date: string
  end_date: string
}

interface TrainerSession extends PlannedSession {
  id: string
  trainer_id: string | null
}

export const isAway = (periods: Unavailability[], trainerId: string, day: string) =>
  periods.some((p) => p.trainer_id === trainerId && p.start_date <= day && day <= p.end_date)

export interface TrainerConflict<T> {
  /** Null when the trainer is away. */
  session: T | null
  days: string[]
}

/** Days of the planned session when the trainer is away or already teaching. */
export function trainerConflicts<T extends TrainerSession>(
  planned: PlannedSession & { id?: string },
  trainerId: string,
  sessions: T[],
  periods: Unavailability[],
): TrainerConflict<T>[] {
  const length = daysBetween(planned.start_date, planned.end_date)
  if (!(length >= 0)) return []
  const days = Array.from({ length: length + 1 }, (_, i) => addDays(planned.start_date, i)).filter((day) => runsOn(planned, day))
  const others = sessions.filter((s) => s.trainer_id === trainerId && s.id !== planned.id)
  return [
    { session: null, days: days.filter((day) => isAway(periods, trainerId, day)) },
    ...others.map((session) => ({ session, days: days.filter((day) => runsOn(session, day)) })),
  ].filter((conflict) => conflict.days.length > 0)
}
