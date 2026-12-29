import type { Tables } from '@/types/supabase'

type Subcontractor = Pick<
  Tables<'subcontractors'>,
  'has_quality_charter' | 'contract_start' | 'contract_end' | 'last_evaluation_date'
>

/** What is missing to prove the subcontractor is followed up (Qualiopi ind. 27). */
export function missingItems(subcontractor: Subcontractor, today: string): string[] {
  const missing: string[] = []
  if (!subcontractor.has_quality_charter) missing.push('Charte qualité à faire signer')
  if (!subcontractor.contract_start) missing.push('Contrat à renseigner')
  else if (subcontractor.contract_end && subcontractor.contract_end < today) missing.push('Contrat expiré')
  if (!subcontractor.last_evaluation_date) missing.push('Aucune évaluation')
  return missing
}

export function isInOrder(subcontractor: Subcontractor, today: string): boolean {
  return missingItems(subcontractor, today).length === 0
}
