import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/msw-server'
import { lookupSiret } from './siret-lookup'

const place = {
  siret: '12345678900011',
  activite_principale: '62.01Z',
  adresse: '1 RUE DE PARIS 69001 LYON',
  code_postal: '69001',
  libelle_commune: 'LYON',
  liste_idcc: ['9999', '1486'],
}
const other = { ...place, siret: '12345678900029', liste_idcc: null, code_postal: null }

function answer(results: unknown[], status = 200) {
  server.use(http.get('https://recherche-entreprises.api.gouv.fr/search', () => HttpResponse.json({ results }, { status })))
}

describe('lookupSiret', () => {
  it('reads the establishment, not the head office', async () => {
    answer([{ siren: '123456789', nom_raison_sociale: 'NOVA', nom_complet: 'NOVA (N)', siege: other, matching_etablissements: [place] }])
    expect(await lookupSiret('12345678900011')).toEqual({
      siret: '12345678900011',
      name: 'NOVA',
      siren: '123456789',
      naf_code: '6201Z',
      idccs: ['1486'],
      address: { street: '1 RUE DE PARIS', postal_code: '69001', city: 'LYON' },
    })
    expect(await lookupSiret('12345678900029')).toMatchObject({ idccs: [], address: null })
  })

  it('finds nothing for another SIRET, and reports an unavailable service', async () => {
    answer([{ siren: '1', nom_raison_sociale: null, nom_complet: 'X', siege: other, matching_etablissements: [] }])
    expect(await lookupSiret('99999999900011')).toBeNull()
    answer([], 429)
    await expect(lookupSiret('99999999900011')).rejects.toThrow()
  })
})
