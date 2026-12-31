import { describe, expect, it } from 'vitest'
import {
  costOf,
  formationPrompt,
  keepSourced,
  searchedUrls,
  watchPrompt,
  type WatchItem,
} from '../../../supabase/functions/ai-assistant/prompts'

const item = (source_url: string, published_on: string | null = null): WatchItem => ({
  category: 'legale',
  title: 't',
  published_on,
  source: 's',
  source_url,
  summary: 'r',
  advice: null,
})
const TODAY = '2026-12-31'

describe('keepSourced', () => {
  it('drops links the search never returned', () => {
    const items = [item('https://www.cnil.fr/a'), item('https://www.cnil.fr/invente'), item('javascript:alert(1)'), item('')]
    expect(keepSourced(items, ['https://www.cnil.fr/a'], TODAY).map((i) => i.source_url)).toEqual(['https://www.cnil.fr/a'])
  })

  it('matches www, trailing slash and tracking variants once, and keeps meaningful parameters', () => {
    const found = ['http://www.cnil.fr/a/?trk=x&utm_source=y', 'https://cnil.fr/b?id=2']
    const kept = keepSourced([item('https://cnil.fr/a'), item('https://www.cnil.fr/a/'), item('https://cnil.fr/b?id=3')], found, TODAY)
    expect(kept.map((i) => i.source_url)).toEqual(['https://www.cnil.fr/a/'])
  })

  it('ignores impossible or future dates', () => {
    const dates = ['2026-12-01', '2027-01-01', 'décembre 2026', '2026-13-01', null]
    const items = dates.map((date, i) => item(`https://cnil.fr/${i}`, date))
    const kept = keepSourced(items, items.map((i) => i.source_url), TODAY)
    expect(kept.map((i) => i.published_on)).toEqual(['2026-12-01', null, null, null, null])
  })
})

it('finds the search results at any depth, not the errors', () => {
  expect(
    searchedUrls([
      { type: 'text', text: 'x' },
      { type: 'web_search_tool_result', content: [{ type: 'web_search_result', url: 'https://a.fr' }] },
      { type: 'web_search_tool_result', content: { type: 'web_search_tool_result_error', error_code: 'max_uses_exceeded' } },
    ]),
  ).toEqual(['https://a.fr'])
})

describe('formationPrompt', () => {
  it('only sends the known fields', () => {
    const prompt = formationPrompt({ title: 'Excel', duration_hours: 14, beneficiary: 'Marie Durand', notes: ' ' })
    expect(prompt).toBe('Titre : Excel\nDurée totale en heures : 14')
  })

  it('needs a title', () => {
    expect(formationPrompt({ title: ' a ' })).toBeNull()
    expect(formationPrompt(null)).toBeNull()
  })
})

it('lists what was already reported', () => {
  expect(watchPrompt(TODAY, [])).not.toContain('Déjà signalées')
  expect(watchPrompt(TODAY, [])).toContain('depuis le 2026-10-17')
  expect(watchPrompt(TODAY, [{ title: 'A', source_url: 'https://a.fr' }])).toContain('- A (https://a.fr)')
})

it('prices tokens and searches', () => {
  expect(costOf({ input_tokens: 100_000, output_tokens: 10_000, server_tool_use: { web_search_requests: 5 } })).toBeCloseTo(0.065)
  expect(costOf({ input_tokens: 100_001, output_tokens: 10_000 })).toBeCloseTo(0.075)
})
