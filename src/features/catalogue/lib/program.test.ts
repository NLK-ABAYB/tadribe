import { describe, expect, it } from 'vitest'
import { programHours, readProgram } from './program'

describe('readProgram', () => {
  it('reads modules and fills the missing fields', () => {
    expect(readProgram([{ title: 'Bases', duration_hours: 3.5, content: 'Vocabulaire' }, { title: 'Pratique' }])).toEqual([
      { title: 'Bases', duration_hours: 3.5, content: 'Vocabulaire' },
      { title: 'Pratique', duration_hours: null, content: '' },
    ])
  })

  it('ignores anything that is not a titled module', () => {
    expect(readProgram(null)).toEqual([])
    expect(readProgram({ title: 'Bases' })).toEqual([])
    expect(readProgram(['Bases', null, [], { title: '  ' }, { duration_hours: 2 }])).toEqual([])
  })
})

it('adds up module hours', () => {
  expect(programHours(readProgram([{ title: 'a', duration_hours: 3.5 }, { title: 'b' }, { title: 'c', duration_hours: 7 }]))).toBe(10.5)
})
