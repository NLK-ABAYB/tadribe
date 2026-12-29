import { expect, it } from 'vitest'
import { readLines, toLines } from './lines'

it('keeps one trimmed item per non-empty line', () => {
  expect(toLines(' Décision A \n\n  \nDécision B')).toEqual(['Décision A', 'Décision B'])
})

it('ignores anything that is not a list of texts', () => {
  expect(readLines(['a', 1, null, 'b'])).toEqual(['a', 'b'])
  expect(readLines({ a: 'b' })).toEqual([])
  expect(readLines(null)).toEqual([])
})
