import { toIsoDay } from '@/lib/dates'

export const MILESTONES = [3, 6, 12] as const

export const SITUATIONS = {
  emploi_durable: 'Emploi durable (CDI, CDD de 6 mois ou plus, création d’entreprise)',
  emploi_court: 'Emploi de moins de 6 mois',
  alternance: 'Nouveau contrat en alternance',
  etudes: 'Poursuite d’études',
  recherche: 'Recherche d’emploi',
  autre: 'Autre situation',
  sans_reponse: 'Sans réponse',
} as const

const POSITIVE = ['emploi_durable', 'emploi_court', 'alternance', 'etudes']

export interface Followup {
  months: number
  situation: string
}

export function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number)
  const lastDay = new Date(year, month - 1 + months + 1, 0).getDate()
  return toIsoDay(new Date(year, month - 1 + months, Math.min(day, lastDay)))
}

/** Dernière échéance atteinte et sans réponse notée. Au-delà de 18 mois, on ne relance plus. */
export function dueMilestone(endDate: string, followups: Followup[], today: string): number | null {
  if (addMonths(endDate, 18) < today) return null
  const reached = MILESTONES.filter((m) => addMonths(endDate, m) <= today).at(-1)
  if (!reached || followups.some((f) => f.months >= reached)) return null
  return reached
}

export interface InsertionRow {
  formation: string
  followups: Followup[]
}

/** Dernière situation connue de chaque personne, par formation. */
export function insertionByFormation(rows: InsertionRow[]) {
  const formations = new Map<string, { answered: number; positive: number; silent: number }>()
  for (const { formation, followups } of rows) {
    if (followups.length === 0) continue
    const entry = formations.get(formation) ?? { answered: 0, positive: 0, silent: 0 }
    const last = followups.filter((f) => f.situation !== 'sans_reponse').sort((a, b) => b.months - a.months)[0]
    if (!last) entry.silent += 1
    else {
      entry.answered += 1
      if (POSITIVE.includes(last.situation)) entry.positive += 1
    }
    formations.set(formation, entry)
  }
  return [...formations]
    .map(([formation, e]) => ({ formation, ...e, rate: e.answered > 0 ? Math.round((e.positive / e.answered) * 100) : null }))
    .sort((a, b) => a.formation.localeCompare(b.formation, 'fr'))
}
