import { describe, expect, it } from 'vitest'
import { decodeCsv, parseCsv, readRecords, toCsv } from './csv'

describe('parseCsv', () => {
  it('reads quotes, escaped quotes and line breaks inside a cell', () => {
    expect(parseCsv('Nom;Note\r\n"Dupont; fils";"dit ""ok""\nhier"\r\n')).toEqual([
      ['Nom', 'Note'],
      ['Dupont; fils', 'dit "ok"\nhier'],
    ])
  })

  it('detects commas and tabs, and skips empty lines', () => {
    expect(parseCsv('a,b\n1,2\n,\n\n')).toEqual([['a', 'b'], ['1', '2']])
    expect(parseCsv('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']])
  })
})

describe('toCsv', () => {
  it('neutralises formulas', () => {
    expect(toCsv([['=HYPERLINK("x")']])).toContain(`"'=HYPERLINK(""x"")"`)
  })

  it('round-trips through parseCsv and readRecords', () => {
    const csv = toCsv([['Téléphone', 'Nom'], ['+33 1 02', 'A;"B"']])
    expect(readRecords(parseCsv(csv), [{ field: 'name', header: 'nom' }, { field: 'phone', header: 'TELEPHONE' }]).records)
      .toEqual([{ name: 'A;"B"', phone: '+33 1 02' }])
  })
})

it('decodes files saved by Excel in Windows-1252', () => {
  expect(decodeCsv(new Uint8Array([0x45, 0xe9]).buffer)).toBe('Eé')
  expect(decodeCsv(new Uint8Array([0xc3, 0xa9]).buffer)).toBe('é')
})
