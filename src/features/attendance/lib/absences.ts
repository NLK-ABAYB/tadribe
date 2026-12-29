import { addDays, formatDay } from '@/lib/dates'

/** Days after the first absence when each reminder is due. */
const REMINDER_DAYS = [1, 3, 7]

export interface Absence {
  id: string
  enrollment_id: string
  /** Set when the absence is closed, whether it was justified or not. */
  absence_reason: string | null
  session_slots: { slot_date: string }
}

export interface AbsenceFollowUp<T extends Absence> {
  enrollmentId: string
  absences: T[]
  remindersDone: number
  /** Null once every reminder was made. */
  nextOn: string | null
  isDue: boolean
}

/** Open absences by learner and session, the most urgent first. */
export function followUps<T extends Absence>(
  absences: T[],
  reminders: { enrollment_id: string; sent_on: string }[],
  today: string,
): AbsenceFollowUp<T>[] {
  const groups = new Map<string, T[]>()
  for (const absence of absences) {
    if (absence.absence_reason !== null) continue
    groups.set(absence.enrollment_id, [...(groups.get(absence.enrollment_id) ?? []), absence])
  }
  return [...groups]
    .map(([enrollmentId, open]) => {
      const sorted = open.sort((a, b) => a.session_slots.slot_date.localeCompare(b.session_slots.slot_date))
      const first = sorted[0].session_slots.slot_date
      const done = reminders.filter((r) => r.enrollment_id === enrollmentId && r.sent_on >= first).length
      const nextOn = done < REMINDER_DAYS.length ? addDays(first, REMINDER_DAYS[done]) : null
      return { enrollmentId, absences: sorted, remindersDone: done, nextOn, isDue: nextOn !== null && nextOn <= today }
    })
    .sort((a, b) => (a.nextOn ?? '9999').localeCompare(b.nextOn ?? '9999'))
}

export const absenceDays = (absences: Absence[]) => [...new Set(absences.map((a) => a.session_slots.slot_date))].sort()

export function absenceEmail(input: { firstName: string; formation: string; days: string[]; organization: string }) {
  const dates = input.days.map(formatDay).join(', ')
  return {
    subject: `Votre absence à la formation ${input.formation}`,
    body: `Bonjour ${input.firstName},

Vous étiez absent(e) à la formation « ${input.formation} » (${dates}).

Pouvez-vous nous dire si tout va bien et si vous comptez reprendre la formation ? Merci de nous transmettre un justificatif si vous en avez un.

Nous pouvons aussi voir ensemble comment rattraper ce qui a été vu.

Cordialement,
${input.organization}`,
  }
}
