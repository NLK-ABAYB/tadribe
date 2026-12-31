import type { SupportCase } from './use-support'

type CaseRow = Pick<SupportCase, 'description' | 'reported_on' | 'handled_on' | 'handling' | 'closed_on' | 'outcome'>

/** Les mêmes règles que la base, avec un message clair. */
export function caseProblem(row: CaseRow): string | null {
  if (!row.description) return 'Décrivez la situation'
  if (!row.handled_on !== !row.handling) return 'Indiquez à la fois ce qui a été fait et la date'
  if (row.handled_on && row.handled_on < row.reported_on) return 'La prise en charge ne peut pas précéder le signalement'
  if (!row.closed_on !== !row.outcome) return 'Pour clore, indiquez l’issue et la date'
  if (row.closed_on && !row.handled_on) return 'Indiquez ce qui a été fait avant de clore'
  if (row.closed_on && row.closed_on < row.reported_on) return 'La clôture ne peut pas précéder le signalement'
  return null
}
