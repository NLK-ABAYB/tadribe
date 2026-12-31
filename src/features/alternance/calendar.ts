import { addDays } from '@/lib/dates'
import type { Json } from '@/types/supabase'

export const WEEK_KINDS = {
  centre: 'Centre',
  entreprise: 'Entreprise',
  mixte: 'Les deux',
  conges: 'Fermé',
} as const
export type WeekKind = keyof typeof WEEK_KINDS

/** Enregistré dans sessions.alternance_calendar. Chaque semaine est désignée par son lundi. */
export interface AlternanceCalendar {
  weeks: Record<string, WeekKind>
  note: string
}

export function readCalendar(json: Json | undefined): AlternanceCalendar | null {
  if (!json || typeof json !== 'object' || Array.isArray(json)) return null
  const { weeks, note } = json
  if (!weeks || typeof weeks !== 'object' || Array.isArray(weeks)) return null
  const known = Object.entries(weeks).filter((entry): entry is [string, WeekKind] => String(entry[1]) in WEEK_KINDS)
  return known.length > 0 ? { weeks: Object.fromEntries(known), note: typeof note === 'string' ? note : '' } : null
}

export function mondayOf(day: string): string {
  return addDays(day, -((new Date(day).getUTCDay() + 6) % 7))
}

export function sessionWeeks(start: string, end: string): string[] {
  const weeks: string[] = []
  for (let monday = mondayOf(start); monday <= end; monday = addDays(monday, 7)) weeks.push(monday)
  return weeks
}

/** Rythme régulier, qui commence au centre. */
export function regularWeeks(weeks: string[], centre: number, company: number): Record<string, WeekKind> {
  return Object.fromEntries(weeks.map((week, i) => [week, i % (centre + company) < centre ? 'centre' : 'entreprise']))
}

/** Au centre les semaines où des séances sont prévues, en entreprise les autres. */
export function weeksFromSlots(weeks: string[], slotDays: string[]): Record<string, WeekKind> {
  const busy = new Set(slotDays.map(mondayOf))
  return Object.fromEntries(weeks.map((week) => [week, busy.has(week) ? 'centre' : 'entreprise']))
}

/** Séances prévues une semaine où l'apprenti n'est pas au centre. */
export function conflictingWeeks(calendar: Record<string, WeekKind>, slotDays: string[]): string[] {
  return [...new Set(slotDays.map(mondayOf))]
    .filter((week) => calendar[week] === 'entreprise' || calendar[week] === 'conges')
    .sort()
}

/** Une semaine à cheval sur deux mois est rangée dans le mois de son lundi. */
export function byMonth(weeks: string[]): { month: string; weeks: string[] }[] {
  const months: { month: string; weeks: string[] }[] = []
  for (const week of weeks) {
    const month = week.slice(0, 7)
    if (months.at(-1)?.month === month) months.at(-1)!.weeks.push(week)
    else months.push({ month, weeks: [week] })
  }
  return months
}

export const monthLabel = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** Du lundi au vendredi. */
export function weekLabel(monday: string): string {
  const [, month, day] = monday.split('-')
  const [, endMonth, endDay] = addDays(monday, 4).split('-')
  return month === endMonth ? `${day}-${endDay}/${month}` : `${day}/${month}-${endDay}/${endMonth}`
}

export function nextKind(kind: WeekKind | undefined): WeekKind {
  const kinds = Object.keys(WEEK_KINDS) as WeekKind[]
  return kinds[(kind ? kinds.indexOf(kind) + 1 : 0) % kinds.length]
}

export function countKinds(weeks: string[], calendar: Record<string, WeekKind>) {
  const count = (kind: WeekKind) => weeks.filter((week) => calendar[week] === kind).length
  return { centre: count('centre'), entreprise: count('entreprise'), mixte: count('mixte'), conges: count('conges') }
}
