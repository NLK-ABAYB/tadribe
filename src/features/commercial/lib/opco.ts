import type { Tables } from '@/types/supabase'
import { FORESTRY_IDCC, IDCC_BY_OPCO } from './opco-idcc'
import { OPCO_BY_NAF } from './opco-naf'

export type Opco = Pick<Tables<'opcos'>, 'id' | 'code' | 'name'>

const codes = (list: string) => list.trim().split(/\s+/)
const OPCO_BY_IDCC = new Map(
  Object.entries(IDCC_BY_OPCO).flatMap(([opco, list]) => codes(list).map((idcc) => [idcc, opco] as const)),
)
const FORESTRY = new Set(codes(FORESTRY_IDCC))
const FORESTRY_OPCO_BY_NAF: Record<string, string> = {
  '1610A': 'AKTO', '1610B': 'AKTO', '1621Z': 'AKTO', '1622Z': 'AKTO', '1623Z': 'AKTO', '1624Z': 'AKTO',
  '0210Z': 'OCAPIAT', '0240Z': 'OCAPIAT',
}

/** Declared by companies without an agreement of their own: they say nothing about the OPCO. */
const PLACEHOLDER_IDCC = new Set(['5100', '5501', '9998', '9999'])

/** Four digits, or null when no real agreement is given. */
export function normalizeIdcc(idcc: string | null | undefined): string | null {
  const code = (idcc ?? '').trim().padStart(4, '0')
  return code === '0000' || PLACEHOLDER_IDCC.has(code) ? null : code
}

/** "62.01Z" and "6201Z" are the same activity. */
export const normalizeNaf = (naf: string | null | undefined) => (naf ?? '').replace(/[\s.]/g, '').toUpperCase()

export interface OpcoSuggestion {
  opco: Opco
  /** The collective agreement decides; the activity code only gives a likely answer. */
  certain: boolean
}

export function suggestOpco(
  company: { idcc?: string | null; naf_code?: string | null },
  opcos: Opco[] | undefined,
): OpcoSuggestion | null {
  const idcc = normalizeIdcc(company.idcc)
  const naf = normalizeNaf(company.naf_code)
  // An agreement we do not know is no reason to trust the activity code instead.
  const code = !idcc ? OPCO_BY_NAF.get(naf) : FORESTRY.has(idcc) ? FORESTRY_OPCO_BY_NAF[naf] : OPCO_BY_IDCC.get(idcc)
  const opco = opcos?.find((o) => o.code === code)
  return opco ? { opco, certain: idcc !== null } : null
}

/** Companies without an OPCO whose collective agreement gives it, grouped by OPCO id. */
export function opcosToAssign(
  companies: Pick<Tables<'companies'>, 'id' | 'idcc' | 'naf_code' | 'opco_id'>[],
  opcos: Opco[] | undefined,
): Map<string, string[]> {
  const groups = new Map<string, string[]>()
  for (const company of companies) {
    const suggestion = company.opco_id ? null : suggestOpco(company, opcos)
    if (!suggestion?.certain) continue
    groups.set(suggestion.opco.id, [...(groups.get(suggestion.opco.id) ?? []), company.id])
  }
  return groups
}
