import { installmentsProblem, proposeInstallments } from './installments'

const terms = { total: 1000.01, start: '2027-03-01', end: '2027-05-30', earliest: '2027-01-15' }

describe('proposeInstallments', () => {
  it('asks for 30 % first, then spreads the balance until the end of the session', () => {
    expect(proposeInstallments(terms, 4)).toEqual([
      { due_on: '2027-01-15', amount: 300 },
      { due_on: '2027-03-31', amount: 233.33 },
      { due_on: '2027-04-30', amount: 233.33 },
      { due_on: '2027-05-30', amount: 233.35 },
    ])
  })

  it('asks for a single payment on the last day', () => {
    expect(proposeInstallments(terms, 1)).toEqual([{ due_on: '2027-05-30', amount: 1000.01 }])
  })

  it.each([1, 2, 3, 7, 12])('always gives a valid schedule (%i payments)', (count) => {
    for (const earliest of ['2027-01-15', '2027-03-20', '2027-07-01']) {
      expect(installmentsProblem(proposeInstallments({ ...terms, earliest }, count), { ...terms, earliest })).toBeNull()
    }
    const oneDay = { ...terms, end: terms.start }
    expect(installmentsProblem(proposeInstallments(oneDay, count), oneDay)).toBeNull()
  })
})

describe('installmentsProblem', () => {
  const check = (...lines: [string, number][]) =>
    installmentsProblem(lines.map(([due_on, amount]) => ({ due_on, amount })), { ...terms, total: 1000 })

  it('refuses a wrong total, an early payment and a deposit above 30 %', () => {
    expect(check(['2027-03-01', 900])).toMatch(/total des échéances/)
    expect(check(['2027-01-14', 100], ['2027-03-01', 900])).toMatch(/15\/01\/2027/)
    expect(check(['2027-02-01', 300.01], ['2027-03-01', 699.99])).toMatch(/30 %/)
    expect(check(['', 1000])).toMatch(/une date/)
  })

  it('accepts 30 % before the session and the rest from the first day', () => {
    expect(check(['2027-02-01', 300], ['2027-03-01', 700])).toBeNull()
  })
})
