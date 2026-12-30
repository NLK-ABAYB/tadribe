import { toCsv, type CsvColumn } from '@/lib/csv'
import type { Tables, TablesInsert } from '@/types/supabase'
import { suggestOpco, type Opco } from './opco'

export interface ImportPlan<Row> {
  rows: Row[]
  /** Line numbers count the header as line 1, as a spreadsheet does. */
  skipped: { line: number; name: string; reason: string }[]
}

type CompanyField =
  | 'name' | 'siret' | 'siren' | 'email' | 'phone' | 'website' | 'naf_code' | 'idcc' | 'workforce_size'
  | 'street' | 'postal_code' | 'city' | 'is_client' | 'notes'

export const COMPANY_COLUMNS: CsvColumn<CompanyField>[] = [
  { field: 'name', header: 'Nom', aliases: ['Entreprise', 'Raison sociale', 'Société'] },
  { field: 'siret', header: 'SIRET' },
  { field: 'siren', header: 'SIREN' },
  { field: 'email', header: 'Email', aliases: ['E-mail', 'Mail', 'Courriel'] },
  { field: 'phone', header: 'Téléphone', aliases: ['Tel'] },
  { field: 'website', header: 'Site web', aliases: ['Site'] },
  { field: 'naf_code', header: 'Code NAF', aliases: ['NAF', 'APE', 'Code APE'] },
  { field: 'idcc', header: 'IDCC' },
  { field: 'workforce_size', header: 'Effectif' },
  { field: 'street', header: 'Adresse', aliases: ['Rue'] },
  { field: 'postal_code', header: 'Code postal', aliases: ['CP'] },
  { field: 'city', header: 'Ville' },
  { field: 'is_client', header: 'Client' },
  { field: 'notes', header: 'Notes' },
]

type ContactField = 'first_name' | 'last_name' | 'email' | 'phone' | 'job_title' | 'contact_type' | 'company' | 'notes'

export const CONTACT_COLUMNS: CsvColumn<ContactField>[] = [
  { field: 'first_name', header: 'Prénom' },
  { field: 'last_name', header: 'Nom', aliases: ['Nom de famille'] },
  { field: 'email', header: 'Email', aliases: ['E-mail', 'Mail', 'Courriel'] },
  { field: 'phone', header: 'Téléphone', aliases: ['Tel', 'Mobile', 'Portable'] },
  { field: 'job_title', header: 'Fonction', aliases: ['Poste'] },
  { field: 'contact_type', header: 'Type de contact', aliases: ['Type'] },
  { field: 'company', header: 'Entreprise', aliases: ['Société', 'Raison sociale'] },
  { field: 'notes', header: 'Notes' },
]

type Company = Pick<Tables<'companies'>, 'id' | 'name' | 'siret'>
type Contact = Pick<Tables<'contacts'>, 'first_name' | 'last_name' | 'email' | 'company_id'>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const key = (text: string | null) => (text ?? '').trim().toLowerCase()
const compact = (text: string) => text.replace(/[\s.\u00a0-]/g, '')

function plan<Source, Row>(
  records: Source[],
  nameOf: (record: Source) => string,
  read: (record: Source) => Row | string,
): ImportPlan<Row> {
  const result: ImportPlan<Row> = { rows: [], skipped: [] }
  records.forEach((record, index) => {
    const row = read(record)
    if (typeof row === 'string') result.skipped.push({ line: index + 2, name: nameOf(record), reason: row })
    else result.rows.push(row)
  })
  return result
}

export function planCompanyImport(
  records: Record<CompanyField, string>[],
  existing: Company[],
  organizationId: string,
  opcos: Opco[] = [],
): ImportPlan<TablesInsert<'companies'>> {
  const sirets = new Set(existing.map((c) => c.siret).filter(Boolean))
  // Two branches can share a name: it only identifies companies without a SIRET.
  const names = new Set(existing.map((c) => key(c.name)))

  return plan(records, (r) => r.name, (r) => {
    if (!r.name) return 'Nom manquant'
    const siret = compact(r.siret)
    const siren = compact(r.siren) || siret.slice(0, 9)
    const naf = compact(r.naf_code).toUpperCase()
    if (siret && !/^\d{14}$/.test(siret)) return 'SIRET invalide (14 chiffres attendus, colonne à mettre au format texte)'
    if (siren && !/^\d{9}$/.test(siren)) return 'SIREN invalide (9 chiffres attendus)'
    if (r.email && !EMAIL.test(r.email)) return 'Email invalide'
    if (r.phone.length > 20) return 'Téléphone trop long'
    if (naf.length > 6) return 'Code NAF invalide'
    if (r.idcc && !/^\d{1,4}$/.test(r.idcc)) return 'IDCC invalide (4 chiffres attendus)'
    if (r.workforce_size && !/^\d{1,7}$/.test(compact(r.workforce_size))) return 'Effectif invalide'
    if (siret ? sirets.has(siret) : names.has(key(r.name))) return 'Déjà présente'
    if (siret) sirets.add(siret)
    names.add(key(r.name))

    const isClient = ['oui', 'o', 'x', '1', 'true', 'vrai'].includes(key(r.is_client))
    const idcc = r.idcc ? r.idcc.padStart(4, '0') : null
    const suggestion = suggestOpco({ idcc }, opcos)
    const hasAddress = r.street || r.postal_code || r.city
    return {
      organization_id: organizationId,
      name: r.name,
      siret: siret || null,
      siren: siren || null,
      email: r.email || null,
      phone: r.phone || null,
      website: r.website || null,
      naf_code: naf || null,
      idcc,
      opco_id: suggestion?.opco.id ?? null,
      workforce_size: r.workforce_size ? Number(compact(r.workforce_size)) : null,
      address: hasAddress ? { street: r.street, postal_code: r.postal_code, city: r.city } : null,
      notes: r.notes || null,
      is_client: isClient,
      is_prospect: !isClient,
    }
  })
}

export function planContactImport(
  records: Record<ContactField, string>[],
  existing: Contact[],
  companies: Company[],
  organizationId: string,
): ImportPlan<TablesInsert<'contacts'>> {
  const identity = (c: Contact) => `${key(c.first_name)}|${key(c.last_name)}|${c.company_id ?? ''}`
  const emails = new Set(existing.map((c) => key(c.email)).filter(Boolean))
  const people = new Set(existing.map(identity))

  return plan(records, (r) => `${r.first_name} ${r.last_name}`.trim(), (r) => {
    if (!r.first_name || !r.last_name) return 'Prénom ou nom manquant'
    if (r.email && !EMAIL.test(r.email)) return 'Email invalide'
    if (r.phone.length > 20) return 'Téléphone trop long'
    const matches = r.company ? companies.filter((c) => key(c.name) === key(r.company)) : []
    if (r.company && matches.length === 0) return `Entreprise inconnue : ${r.company}`
    if (matches.length > 1) return `Plusieurs entreprises s’appellent ${r.company}`

    const contact = {
      organization_id: organizationId,
      company_id: matches[0]?.id ?? null,
      first_name: r.first_name,
      last_name: r.last_name,
      email: r.email || null,
      phone: r.phone || null,
      job_title: r.job_title || null,
      contact_type: r.contact_type || null,
      notes: r.notes || null,
    }
    if (emails.has(key(r.email)) || people.has(identity(contact))) return 'Déjà présent'
    if (r.email) emails.add(key(r.email))
    people.add(identity(contact))
    return contact
  })
}

export function companiesToCsv(companies: Tables<'companies'>[]): string {
  return toCsv([
    COMPANY_COLUMNS.map((c) => c.header),
    ...companies.map((company) => {
      const address = (company.address ?? {}) as Record<string, string | undefined>
      return COMPANY_COLUMNS.map(({ field }) => {
        if (field === 'street' || field === 'postal_code' || field === 'city') return address[field]
        if (field === 'is_client') return company.is_client ? 'oui' : 'non'
        return company[field]
      })
    }),
  ])
}

export function contactsToCsv(contacts: Tables<'contacts'>[], companies: Company[]): string {
  const names = new Map(companies.map((c) => [c.id, c.name]))
  return toCsv([
    CONTACT_COLUMNS.map((c) => c.header),
    ...contacts.map((contact) =>
      CONTACT_COLUMNS.map(({ field }) =>
        field === 'company' ? names.get(contact.company_id ?? '') : contact[field],
      ),
    ),
  ])
}
