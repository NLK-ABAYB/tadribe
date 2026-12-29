import { describe, expect, it } from 'vitest'
import { parseCsv, readRecords } from '@/lib/csv'
import type { Tables } from '@/types/supabase'
import {
  COMPANY_COLUMNS,
  CONTACT_COLUMNS,
  companiesToCsv,
  planCompanyImport,
  planContactImport,
} from './csv-import'

const companies = (csv: string) => readRecords(parseCsv(csv), COMPANY_COLUMNS).records
const contacts = (csv: string) => readRecords(parseCsv(csv), CONTACT_COLUMNS).records
const known = { id: 'c1', name: 'Exemple SA', siret: '12345678900011' }

describe('planCompanyImport', () => {
  it('cleans values and derives the SIREN', () => {
    const { rows } = planCompanyImport(
      companies('Raison sociale;SIRET;IDCC;Ville;Client\nNova;987 654 321 00012;16;Lyon;Oui'), [], 'o')
    expect(rows[0]).toMatchObject({
      name: 'Nova', siret: '98765432100012', siren: '987654321', idcc: '0016', is_client: true, is_prospect: false,
      address: { street: '', postal_code: '', city: 'Lyon' },
    })
  })

  it('skips known companies, repeated lines and SIRET mangled by Excel', () => {
    const { rows, skipped } = planCompanyImport(
      companies('Nom;SIRET\nAutre nom;12345678900011\nNova;\nnova;\nTruc;1,23457E+13\n;'), [known], 'o')
    expect(rows.map((r) => r.name)).toEqual(['Nova'])
    expect(skipped.map((s) => s.line)).toEqual([2, 4, 5])
  })

  it('accepts two branches of the same company', () => {
    expect(planCompanyImport(companies('Nom;SIRET\nExemple SA;12345678900029'), [known], 'o').rows).toHaveLength(1)
  })

  it('finds nothing new in its own export', () => {
    const csv = companiesToCsv([{ ...known, phone: '+33 1' } as Tables<'companies'>])
    expect(planCompanyImport(companies(csv), [known], 'o')).toMatchObject({ rows: [], skipped: [{ reason: 'Déjà présente' }] })
  })
})

describe('planContactImport', () => {
  it('links the company by name and rejects unknown ones', () => {
    const { rows, skipped } = planContactImport(
      contacts('Prénom,Nom,Entreprise\nLea,Morel,exemple sa\nAli,Benali,Inconnue'), [], [known], 'o')
    expect(rows).toMatchObject([{ first_name: 'Lea', company_id: 'c1' }])
    expect(skipped).toEqual([{ line: 3, name: 'Ali Benali', reason: 'Entreprise inconnue : Inconnue' }])
  })

  it('skips a contact already known by email or by name', () => {
    const existing = [{ first_name: 'Lea', last_name: 'Morel', email: 'l@example.fr', company_id: null }]
    const { rows } = planContactImport(
      contacts('Prénom;Nom;Email\nL.;Morel;L@example.fr\nLEA;morel;\nLea;Petit;'), existing, [], 'o')
    expect(rows.map((r) => r.last_name)).toEqual(['Petit'])
  })
})
