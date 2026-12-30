import { describe, expect, it } from 'vitest'
import { opcosToAssign, suggestOpco } from './opco'

const codes = ['ATLAS', 'OPCOEP', 'MOBILITES', 'AKTO', 'OCAPIAT']
const opcos = codes.map((code) => ({ id: code, code, name: code }))
const suggest = (idcc: string | null, naf_code: string | null = null) => {
  const suggestion = suggestOpco({ idcc, naf_code }, opcos)
  return suggestion && [suggestion.opco.code, suggestion.certain]
}

describe('suggestOpco', () => {
  it('reads an IDCC with or without leading zeros', () => {
    expect(suggest('0016')).toEqual(['MOBILITES', true])
    expect(suggest(' 16 ')).toEqual(['MOBILITES', true])
  })

  it('lets the agreement win over the activity', () => {
    expect(suggest('0843', '6201Z')).toEqual(['OPCOEP', true])
    expect(suggest('4242', '6201Z')).toBeNull()
  })

  it('falls back on the activity, as a likely answer', () => {
    expect(suggest(null, '62.01Z')).toEqual(['ATLAS', false])
    expect(suggest('9999', '6201z')).toEqual(['ATLAS', false])
    expect(suggest('', '')).toBeNull()
  })

  it('decides forestry agreements with the activity code', () => {
    expect(suggest('8211', '1610A')).toEqual(['AKTO', true])
    expect(suggest('8211', '0210Z')).toEqual(['OCAPIAT', true])
    expect(suggest('8211', '0220Z')).toBeNull()
  })
})

describe('opcosToAssign', () => {
  it('only keeps certain OPCOs of companies without one', () => {
    const company = { naf_code: '6201Z', opco_id: null }
    const groups = opcosToAssign(
      [
        { ...company, id: '1', idcc: '1486' },
        { ...company, id: '2', idcc: null },
        { ...company, id: '3', idcc: '1486', opco_id: 'OPCOEP' },
        { ...company, id: '4', idcc: '1486' },
      ],
      opcos,
    )
    expect([...groups]).toEqual([['ATLAS', ['1', '4']]])
  })
})
