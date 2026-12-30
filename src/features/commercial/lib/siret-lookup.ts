import { normalizeIdcc, normalizeNaf } from './opco'

interface Establishment {
  siret: string
  activite_principale: string | null
  adresse: string | null
  code_postal: string | null
  libelle_commune: string | null
  liste_idcc: string[] | null
}

export interface SearchAnswer {
  results: {
    siren: string
    nom_raison_sociale: string | null
    nom_complet: string
    siege: Establishment
    matching_etablissements: Establishment[]
  }[]
}

export interface CompanyIdentity {
  siret: string
  name: string
  siren: string
  naf_code: string
  /** Agreements declared for this establishment, without the "no agreement" codes. */
  idccs: string[]
  address: { street: string; postal_code: string; city: string } | null
}

export function readCompany(answer: SearchAnswer, siret: string): CompanyIdentity | null {
  for (const company of answer.results) {
    const place = [company.siege, ...company.matching_etablissements].find((e) => e.siret === siret)
    if (!place) continue
    const postalCode = place.code_postal ?? ''
    const city = place.libelle_commune ?? ''
    const full = place.adresse ?? ''
    const end = postalCode ? full.lastIndexOf(postalCode) : -1
    return {
      siret,
      name: company.nom_raison_sociale || company.nom_complet,
      siren: company.siren,
      naf_code: normalizeNaf(place.activite_principale),
      idccs: [...new Set((place.liste_idcc ?? []).map(normalizeIdcc).filter((idcc) => idcc !== null))],
      address: postalCode ? { street: (end >= 0 ? full.slice(0, end) : full).trim(), postal_code: postalCode, city } : null,
    }
  }
  return null
}

/** Public company directory of the French state: no key, and only the SIRET is sent. */
export async function lookupSiret(siret: string): Promise<CompanyIdentity | null> {
  const query = new URLSearchParams({ q: siret, minimal: 'true', include: 'siege,matching_etablissements', per_page: '5' })
  const response = await fetch(`https://recherche-entreprises.api.gouv.fr/search?${query}`)
  if (!response.ok) throw new Error('L’annuaire des entreprises ne répond pas, réessayez dans un instant')
  return readCompany(await response.json(), siret)
}
