import { toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'

type Slot = Pick<Tables<'session_slots'>, 'id' | 'slot_date' | 'start_time' | 'end_time'>
type Attendance = Pick<Tables<'attendances'>, 'enrollment_id' | 'session_slot_id' | 'is_present'>

export interface AttendanceSummary {
  present: number
  absent: number
  /** Past slots where nobody marked this learner. */
  missing: number
  /** Percentage of marked slots attended, null when nothing is marked yet. */
  rate: number | null
  hours: number
}

export function slotHours(slot: Pick<Slot, 'start_time' | 'end_time'>): number {
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  return Math.max(0, minutes(slot.end_time) - minutes(slot.start_time)) / 60
}

export function rateOf(present: number, absent: number): number | null {
  return present + absent > 0 ? Math.round((present / (present + absent)) * 100) : null
}

export function summarize(
  enrollmentId: string,
  slots: Slot[],
  attendances: Attendance[],
  today: string,
): AttendanceSummary {
  const marks = new Map(
    attendances.filter((a) => a.enrollment_id === enrollmentId).map((a) => [a.session_slot_id, a.is_present]),
  )
  const summary = { present: 0, absent: 0, missing: 0, hours: 0 }
  for (const slot of slots) {
    const mark = marks.get(slot.id)
    if (mark === true) {
      summary.present += 1
      summary.hours += slotHours(slot)
    } else if (mark === false) {
      summary.absent += 1
    } else if (slot.slot_date < today) {
      summary.missing += 1
    }
  }
  return { ...summary, rate: rateOf(summary.present, summary.absent) }
}

/** Morning and afternoon slots for each weekday of the session that has none yet. */
export function missingSlots(startDate: string, endDate: string, existing: Pick<Slot, 'slot_date'>[]) {
  const taken = new Set(existing.map((slot) => slot.slot_date))
  const slots: { slot_date: string; start_time: string; end_time: string; period: string }[] = []
  const day = new Date(`${startDate}T12:00:00`)
  for (; toIsoDay(day) <= endDate; day.setDate(day.getDate() + 1)) {
    const slot_date = toIsoDay(day)
    if (day.getDay() === 0 || day.getDay() === 6 || taken.has(slot_date)) continue
    slots.push(
      { slot_date, start_time: '09:00', end_time: '12:30', period: 'matin' },
      { slot_date, start_time: '13:30', end_time: '17:00', period: 'apres_midi' },
    )
  }
  return slots
}

/** Columns of the printed sheet covered by a slot. */
export function halfDaysOf(slot: { period: string | null; start_time: string }) {
  if (slot.period === 'journee') return { morning: true, afternoon: true }
  const morning = slot.period === null ? slot.start_time < '12:00' : slot.period === 'matin'
  return { morning, afternoon: !morning }
}
