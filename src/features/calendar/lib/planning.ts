import { toIsoDay } from '@/lib/dates'

/** Weeks (Monday first) covering a month, as YYYY-MM-DD. `month` is 0-based. */
export function monthWeeks(year: number, month: number): string[][] {
  const first = new Date(year, month, 1)
  const offset = (first.getDay() + 6) % 7
  const weekCount = Math.ceil((offset + new Date(year, month + 1, 0).getDate()) / 7)
  return Array.from({ length: weekCount }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => toIsoDay(new Date(year, month, 1 - offset + week * 7 + day))),
  )
}

export interface PlannedSession {
  start_date: string
  end_date: string
  session_slots: { slot_date: string; start_time: string; end_time: string }[]
}

function isWeekend(iso: string): boolean {
  const day = new Date(`${iso}T12:00:00`).getDay()
  return day === 0 || day === 6
}

/**
 * Whether a session runs on a day. Its slots decide when it has any; otherwise
 * every weekday between its dates (or its first day, for a weekend session).
 */
export function runsOn(session: PlannedSession, day: string): boolean {
  if (session.session_slots.length > 0) return session.session_slots.some((s) => s.slot_date === day)
  if (day === session.start_date) return true
  return day > session.start_date && day <= session.end_date && !isWeekend(day)
}

export function hoursOn(session: PlannedSession, day: string): string | null {
  const slots = session.session_slots.filter((s) => s.slot_date === day)
  if (slots.length === 0) return null
  const start = slots.map((s) => s.start_time).sort()[0]
  const end = slots.map((s) => s.end_time).sort()[slots.length - 1]
  return `${start.slice(0, 5)} à ${end.slice(0, 5)}`
}
