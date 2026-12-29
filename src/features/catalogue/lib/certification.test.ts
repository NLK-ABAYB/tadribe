import { describe, expect, it } from 'vitest'
import { coverage, franceCompetencesUrl, normalizeCode, readBlocks, readMapping, skillKey } from './certification'

const blocks = readBlocks([{ title: 'Bloc 1', skills: ['Animer', 'Évaluer'] }, 'x', { skills: ['orphelin'] }])
const [animer, evaluer] = blocks[0].skills.map((skill) => skillKey(blocks[0], skill))
const modules = [{ title: 'Module A', duration_hours: 7, content: '' }]

describe('coverage', () => {
  it('ignores malformed blocks', () => {
    expect(blocks).toEqual([{ title: 'Bloc 1', skills: ['Animer', 'Évaluer'] }])
    expect(readMapping(null)).toEqual({})
  })

  it('counts a skill only when one of its modules still exists', () => {
    expect(coverage(blocks, { [animer]: ['Module A'], [evaluer]: ['Supprimé'] }, modules)).toEqual({
      total: 2, covered: 1, complete: false,
    })
    expect(coverage(blocks, { [animer]: ['Module A'], [evaluer]: ['Module A'] }, modules).complete).toBe(true)
  })

  it('is never complete without any skill', () => {
    expect(coverage([], {}, modules).complete).toBe(false)
  })
})

it('accepts any spelling of a code', () => {
  expect(normalizeCode('rncp', 'rncp 37 123')).toBe('RNCP37123')
  expect(normalizeCode('rs', '5589')).toBe('RS5589')
  expect(normalizeCode('rs', 'abc')).toBeNull()
  expect(franceCompetencesUrl('rs', 'RS5589')).toBe('https://www.francecompetences.fr/recherche/rs/5589/')
})
