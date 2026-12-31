import { withdrawalDeadline } from './withdrawal'

it('counts 10 days from the day after the signature, 14 for a remote contract', () => {
  expect(withdrawalDeadline('2026-03-02', false)).toBe('2026-03-12')
  expect(withdrawalDeadline('2026-03-02', true)).toBe('2026-03-16')
})

it.each([
  ['a Saturday', '2026-03-04', '2026-03-16'],
  ['a public holiday', '2026-07-04', '2026-07-15'],
  ['Easter Monday', '2026-03-27', '2026-04-07'],
  ['Ascension Day', '2026-05-04', '2026-05-15'],
  ['Whit Monday', '2027-05-07', '2027-05-18'],
  ['New Year’s Day before a weekend', '2026-12-22', '2027-01-04'],
])('goes on to the next working day after %s', (_label, signed, expected) => {
  expect(withdrawalDeadline(signed, false)).toBe(expected)
})
