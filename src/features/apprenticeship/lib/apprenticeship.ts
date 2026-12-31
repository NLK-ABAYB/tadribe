import type { Json } from '@/types/supabase'

export const VISIT_TYPES = {
  entreprise: 'Visite en entreprise',
  visio: 'Visioconférence',
  telephone: 'Téléphone',
  centre: 'Rendez-vous au centre',
} as const

/** Ce que l'indicateur 15 demande de dire à chaque apprenti. */
export const CHECKLIST = [
  { key: 'droits', label: 'Droits et devoirs de l’apprenti et du salarié' },
  { key: 'securite', label: 'Règles de santé et de sécurité au travail' },
  { key: 'violences', label: 'Violences, harcèlement, discriminations : comment les signaler et à qui' },
  { key: 'mediateur', label: 'Coordonnées du médiateur de l’apprentissage' },
  { key: 'inspection', label: 'Contact de l’inspection du travail' },
] as const

const MINOR_ITEM = { key: 'mineur', label: 'Information renforcée, car l’apprenti est mineur' } as const

export type Checklist = Record<string, string>

export function readChecklist(value: Json): Checklist {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(Object.entries(value).filter((e): e is [string, string] => typeof e[1] === 'string'))
}

function isMinor(birthDate: string | null, on: string | null): boolean {
  if (!birthDate || !on) return false
  const majority = `${Number(birthDate.slice(0, 4)) + 18}${birthDate.slice(4)}`
  return on.slice(0, 10) < majority
}

export function checklistItems(birthDate: string | null, startDate: string | null): { key: string; label: string }[] {
  return isMinor(birthDate, startDate) ? [...CHECKLIST, MINOR_ITEM] : [...CHECKLIST]
}

export interface Followed {
  apprentice_checklist: Json
  beneficiaries: { birth_date: string | null; tutor_contact_id: string | null } | null
  sessions: { start_date: string } | null
  apprenticeship_periods: { period_end: string; apprentice_comment_at: string | null; tutor_comment_at: string | null }[]
  apprentice_visits: { visit_date: string; summary: string | null }[]
}

export function isChecklistDone(row: Pick<Followed, 'apprentice_checklist' | 'beneficiaries' | 'sessions'>): boolean {
  const done = readChecklist(row.apprentice_checklist)
  return checklistItems(row.beneficiaries?.birth_date ?? null, row.sessions?.start_date ?? null).every((i) => done[i.key])
}

export const hasReport = (visit: { summary: string | null }) => !!visit.summary?.trim()

/** Ce qui manque au dossier d'un apprenti. */
export function missingSteps(row: Followed, today: string): string[] {
  const { apprenticeship_periods: periods, apprentice_visits: visits } = row
  const late = visits.filter((v) => v.visit_date <= today && !hasReport(v)).length
  return [
    ...(row.beneficiaries?.tutor_contact_id ? [] : ['Maître d’apprentissage à désigner']),
    ...(isChecklistDone(row) ? [] : ['Informations d’arrivée à donner']),
    ...(periods.length === 0 ? ['Livret à commencer'] : []),
    ...(periods.some((p) => p.period_end <= today && !p.apprentice_comment_at) ? ['Avis de l’apprenti attendu'] : []),
    ...(periods.some((p) => p.period_end <= today && !p.tutor_comment_at) ? ['Avis de l’entreprise attendu'] : []),
    ...(visits.length === 0 ? ['Aucune visite prévue'] : []),
    ...(late > 0 ? ['Compte rendu de visite à écrire'] : []),
  ]
}
