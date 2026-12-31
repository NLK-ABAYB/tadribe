import type { Json } from '@/types/supabase'

export const ACCESSIBILITY_POINTS = {
  acces: 'Arrivée possible en transport ou stationnement adapté à proximité',
  entree: 'Entrée de plain-pied, avec une rampe ou un ascenseur',
  circulation: 'Couloirs et portes assez larges pour un fauteuil roulant',
  salle: 'Table et espace de passage pour un fauteuil dans la salle',
  sanitaires: 'Toilettes adaptées',
  signaletique: 'Indications lisibles jusqu’à la salle',
  confort: 'Éclairage et bruit adaptés aux personnes malvoyantes ou malentendantes',
  evacuation: 'Évacuation prévue pour une personne à mobilité réduite',
  registre: 'Registre public d’accessibilité consultable sur place',
} as const

export const ACCESSIBILITY_ANSWERS = { oui: 'Oui', non: 'Non', sans_objet: 'Sans objet' } as const

type Point = keyof typeof ACCESSIBILITY_POINTS
export type AccessibilityChecks = Partial<Record<Point, keyof typeof ACCESSIBILITY_ANSWERS>>

const POINTS = Object.keys(ACCESSIBILITY_POINTS) as Point[]

export function readChecks(value: Json | undefined): AccessibilityChecks {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    POINTS.filter((point) => String(value[point]) in ACCESSIBILITY_ANSWERS).map((point) => [point, value[point]]),
  )
}

/** Points à améliorer, points sans réponse, et lieu accessible si aucun des deux ne reste. */
export function summarize(checks: AccessibilityChecks) {
  const problems = POINTS.filter((point) => checks[point] === 'non')
  const missing = POINTS.filter((point) => !checks[point]).length
  return {
    problems,
    missing,
    isAccessible: problems.length === 0 && missing === 0,
    label:
      missing === POINTS.length
        ? 'Accessibilité à vérifier'
        : problems.length > 0
          ? `${problems.length} point${problems.length > 1 ? 's' : ''} d’accessibilité à améliorer`
          : missing > 0
            ? `Contrôle d’accessibilité incomplet, reste ${missing} point${missing > 1 ? 's' : ''}`
            : 'Accessible aux personnes handicapées',
  }
}
