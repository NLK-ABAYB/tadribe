import type { Tables, Enums } from '@/types/supabase'

export type DocumentSealType = Enums<'document_seal_type'>
export type AuditOperation = 'INSERT' | 'UPDATE' | 'DELETE'

// Row type narrows `diff` from Json to the shape the trigger actually writes.
export type AuditLogRow = Omit<Tables<'audit_log'>, 'diff' | 'operation'> & {
  diff: { before: Record<string, unknown> | null; after: Record<string, unknown> | null }
  operation: AuditOperation
}

export type DocumentSealRow = Tables<'document_seals'>

export type VerifyVerdict = 'match' | 'hash_mismatch' | 'unknown_token'

export interface VerifyDocumentSealResponse {
  verdict: VerifyVerdict
  document_type?: DocumentSealType
  sealed_at?: string
  file_size?: number | null
}
