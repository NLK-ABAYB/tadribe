/**
 * Email template engine — `{{path.to.var}}` interpolation, HTML escape,
 * variable discovery per doc type. Pure functions for easy unit testing.
 */

/** Match `{{ a.b.c }}`, allowing letters, digits, _ and dots. */
const VAR_RE = /\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function htmlEscape(input: string): string {
  return input.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c] ?? c)
}

/**
 * Resolve a dot-path against a nested object. Returns `undefined` when any
 * segment is missing, and a scalar otherwise.
 */
function resolvePath(vars: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.')
  let node: unknown = vars
  for (const part of parts) {
    if (node == null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return node
}

function stringify(value: unknown): string {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (value instanceof Date) return value.toLocaleDateString('fr-FR')
  return JSON.stringify(value)
}

export interface RenderOptions {
  /** HTML-escape each interpolated value. Default true. */
  escape?: boolean
  /** Rendered in place of a variable whose path doesn't resolve. */
  missingFallback?: string
}

export function renderTemplate(
  source: string,
  vars: Record<string, unknown>,
  options: RenderOptions = {},
): string {
  const { escape = true, missingFallback = '' } = options
  return source.replace(VAR_RE, (_match, path: string) => {
    const resolved = resolvePath(vars, path)
    const asString = resolved === undefined ? missingFallback : stringify(resolved)
    return escape ? htmlEscape(asString) : asString
  })
}

/**
 * Pulls every `{{path}}` out of the template, deduplicated and sorted,
 * so the UI can show "variables actually used".
 */
export function extractVariables(source: string): string[] {
  const seen = new Set<string>()
  let match: RegExpExecArray | null
  const re = new RegExp(VAR_RE.source, VAR_RE.flags)
  while ((match = re.exec(source)) != null) {
    seen.add(match[1])
  }
  return [...seen].sort()
}

/**
 * Catalog of variables available to each document type. Keys are dot-paths
 * the EmailTemplatesPage shows in its picker; each entry says where the
 * value comes from so staff know what to expect.
 */
export const VARIABLE_CATALOG: Record<string, { path: string; description: string }[]> = {
  devis: [
    { path: 'quote.reference', description: 'Numéro du devis' },
    { path: 'quote.total_ht', description: 'Total HT' },
    { path: 'quote.total_ttc', description: 'Total TTC' },
    { path: 'quote.valid_until', description: 'Date de validité' },
    { path: 'recipient.first_name', description: 'Prénom du destinataire' },
    { path: 'recipient.last_name', description: 'Nom du destinataire' },
    { path: 'company.name', description: 'Raison sociale' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
    { path: 'sender.full_name', description: 'Nom de l\'expéditeur' },
  ],
  convention: [
    { path: 'convention.reference', description: 'Numéro de convention' },
    { path: 'formation.title', description: 'Intitulé de la formation' },
    { path: 'session.start_date', description: 'Date de début' },
    { path: 'session.end_date', description: 'Date de fin' },
    { path: 'recipient.first_name', description: 'Prénom du destinataire' },
    { path: 'recipient.last_name', description: 'Nom du destinataire' },
    { path: 'company.name', description: 'Raison sociale' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
  ],
  facture: [
    { path: 'invoice.invoice_number', description: 'Numéro de facture' },
    { path: 'invoice.total_ht', description: 'Total HT' },
    { path: 'invoice.total_ttc', description: 'Total TTC' },
    { path: 'invoice.due_date', description: 'Date d\'échéance' },
    { path: 'invoice.amount_paid', description: 'Montant déjà payé' },
    { path: 'recipient.first_name', description: 'Prénom du destinataire' },
    { path: 'recipient.last_name', description: 'Nom du destinataire' },
    { path: 'company.name', description: 'Raison sociale' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
  ],
  certificat: [
    { path: 'certificate.reference', description: 'Numéro du certificat' },
    { path: 'formation.title', description: 'Intitulé de la formation' },
    { path: 'formation.duration_hours', description: 'Durée (heures)' },
    { path: 'session.start_date', description: 'Date de début' },
    { path: 'session.end_date', description: 'Date de fin' },
    { path: 'beneficiary.first_name', description: 'Prénom du bénéficiaire' },
    { path: 'beneficiary.last_name', description: 'Nom du bénéficiaire' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
  ],
  convocation: [
    { path: 'formation.title', description: 'Intitulé de la formation' },
    { path: 'session.start_date', description: 'Date de début' },
    { path: 'session.end_date', description: 'Date de fin' },
    { path: 'session.location', description: 'Lieu, ou formation à distance' },
    { path: 'dossier.link', description: 'Lien vers la convocation et les documents' },
    { path: 'beneficiary.first_name', description: 'Prénom du bénéficiaire' },
    { path: 'beneficiary.last_name', description: 'Nom du bénéficiaire' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
  ],
  emargement: [
    { path: 'session.code', description: 'Code de la session' },
    { path: 'formation.title', description: 'Intitulé de la formation' },
    { path: 'organization.name', description: 'Nom de l\'organisme' },
  ],
}

export type DocumentType = keyof typeof VARIABLE_CATALOG
