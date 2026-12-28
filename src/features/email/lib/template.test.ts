import { describe, it, expect } from 'vitest'
import { renderTemplate, extractVariables, htmlEscape, VARIABLE_CATALOG } from './template'

describe('htmlEscape', () => {
  it('escapes HTML metacharacters', () => {
    expect(htmlEscape('<b>X&Y</b>')).toBe('&lt;b&gt;X&amp;Y&lt;/b&gt;')
    expect(htmlEscape("l'été \"chaud\"")).toBe('l&#39;été &quot;chaud&quot;')
  })
  it('leaves regular text untouched', () => {
    expect(htmlEscape('Bonjour Monde')).toBe('Bonjour Monde')
  })
})

describe('renderTemplate', () => {
  it('replaces a simple top-level variable', () => {
    expect(renderTemplate('Hello {{name}}', { name: 'Ada' })).toBe('Hello Ada')
  })

  it('resolves nested dot paths', () => {
    const vars = { user: { profile: { first_name: 'Linus' } } }
    expect(renderTemplate('Bonjour {{user.profile.first_name}}', vars)).toBe('Bonjour Linus')
  })

  it('tolerates spaces around the path', () => {
    expect(renderTemplate('Hi {{  user.name  }}', { user: { name: 'Grace' } })).toBe('Hi Grace')
  })

  it('HTML-escapes interpolated values by default', () => {
    expect(renderTemplate('Hi {{name}}', { name: '<script>' })).toBe('Hi &lt;script&gt;')
  })

  it('does NOT escape when `escape: false` is set', () => {
    expect(renderTemplate('Hi {{name}}', { name: '<b>X</b>' }, { escape: false })).toBe('Hi <b>X</b>')
  })

  it('replaces unresolved variables with an empty string by default', () => {
    expect(renderTemplate('A={{missing}}B', {})).toBe('A=B')
  })

  it('honors `missingFallback`', () => {
    expect(renderTemplate('A={{missing.path}}B', {}, { missingFallback: '???' })).toBe('A=???B')
  })

  it('stringifies numbers, booleans and dates', () => {
    expect(renderTemplate('{{n}} {{b}} {{d}}', { n: 42, b: true, d: new Date('2025-03-15') })).toMatch(
      /^42 true 15\/03\/2025$/,
    )
  })

  it('leaves non-variable braces alone', () => {
    expect(renderTemplate('Code: {not a var}', { x: 1 })).toBe('Code: {not a var}')
  })

  it('supports multiple occurrences of the same variable', () => {
    expect(renderTemplate('{{x}} / {{x}} / {{x}}', { x: 'Z' })).toBe('Z / Z / Z')
  })

  it('traversing through a null segment returns the fallback (not a crash)', () => {
    expect(renderTemplate('{{a.b.c}}', { a: null }, { missingFallback: '-' })).toBe('-')
  })
})

describe('extractVariables', () => {
  it('returns each variable once, sorted', () => {
    const tpl = 'Bonjour {{beneficiary.first_name}}, votre formation {{formation.title}} ({{formation.title}}) commence {{session.start_date}}.'
    expect(extractVariables(tpl)).toEqual([
      'beneficiary.first_name',
      'formation.title',
      'session.start_date',
    ])
  })
  it('returns an empty array when there is no variable', () => {
    expect(extractVariables('Texte libre sans variable')).toEqual([])
  })
})

describe('VARIABLE_CATALOG', () => {
  it('covers every sendable document type', () => {
    expect(Object.keys(VARIABLE_CATALOG).sort()).toEqual(
      ['certificat', 'convention', 'convocation', 'devis', 'emargement', 'facture'].sort(),
    )
  })
  it('each entry has at least one variable with a non-empty description', () => {
    for (const [, vars] of Object.entries(VARIABLE_CATALOG)) {
      expect(vars.length).toBeGreaterThan(0)
      for (const v of vars) {
        expect(v.path).toMatch(/^[a-z][a-z0-9_.]*$/)
        expect(v.description.length).toBeGreaterThan(0)
      }
    }
  })
})
