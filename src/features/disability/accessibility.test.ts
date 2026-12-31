import { describe, expect, it } from 'vitest'
import { ACCESSIBILITY_POINTS, readChecks, summarize, type AccessibilityChecks } from './accessibility'

const all = Object.fromEntries(Object.keys(ACCESSIBILITY_POINTS).map((p) => [p, 'oui'])) as AccessibilityChecks

describe('contrôle d’accessibilité d’un lieu', () => {
  it('n’est jamais accessible par défaut', () => {
    expect(summarize({})).toMatchObject({ isAccessible: false, label: 'Accessibilité à vérifier' })
    expect(summarize({ entree: 'oui' }).isAccessible).toBe(false)
  })

  it('est accessible quand chaque point est rempli ou sans objet', () => {
    expect(summarize({ ...all, registre: 'sans_objet' })).toMatchObject({ isAccessible: true, missing: 0 })
  })

  it('liste les points à améliorer', () => {
    const summary = summarize({ ...all, entree: 'non' })
    expect(summary).toMatchObject({ isAccessible: false, problems: ['entree'], label: '1 point d’accessibilité à améliorer' })
  })

  it('ignore une réponse inconnue', () => {
    expect(readChecks({ entree: 'peut-être', salle: 'oui', autre: 'oui' })).toEqual({ salle: 'oui' })
    expect(readChecks(null)).toEqual({})
  })
})
