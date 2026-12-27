// Types locaux pour les tables audit_log + document_seals créées en 024/025.
// À retirer une fois `supabase gen types typescript` régénéré après push distant.

export type DocumentSealType =
  | 'quote'
  | 'invoice'
  | 'convention'
  | 'certificate'
  | 'attendance_sheet'
  | 'convocation'

export type AuditOperation = 'INSERT' | 'UPDATE' | 'DELETE'

export interface AuditLogRow {
  id: string
  organization_id: string
  actor_id: string | null
  actor_role: string | null
  table_name: string
  record_id: string | null
  operation: AuditOperation
  diff: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }
  prev_hash: string
  hash: string
  occurred_at: string
}

export interface DocumentSealRow {
  id: string
  organization_id: string
  document_type: DocumentSealType
  document_id: string
  file_hash: string
  file_size: number | null
  verification_token: string
  sealed_by: string | null
  sealed_at: string
  ts_authority: string | null
  ts_proof: Record<string, unknown> | null
}

export type VerifyVerdict = 'match' | 'hash_mismatch' | 'unknown_token'

export interface VerifyDocumentSealResponse {
  verdict: VerifyVerdict
  document_type?: DocumentSealType
  sealed_at?: string
  file_size?: number | null
}
