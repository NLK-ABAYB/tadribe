import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { AuditLogRow, AuditOperation } from '../lib/types'

export interface AuditLogFilters {
  tableName?: string
  operation?: AuditOperation
  actorId?: string
  since?: string      // ISO timestamp — bornée à occurred_at >= since
  until?: string      // ISO timestamp — bornée à occurred_at <= until
  recordId?: string
  limit?: number
  offset?: number
}

/** Audit log query with optional filters. Page size defaults to 50. */
export function useAuditLog(filters: AuditLogFilters = {}) {
  const limit = filters.limit ?? 50
  const offset = filters.offset ?? 0
  return useQuery({
    queryKey: ['audit-log', filters],
    queryFn: async (): Promise<{ rows: AuditLogRow[]; count: number }> => {
      let q = supabase
        .from('audit_log' as never)
        .select('*', { count: 'exact' })
        .order('occurred_at', { ascending: false })
        .range(offset, offset + limit - 1)
      if (filters.tableName) q = q.eq('table_name', filters.tableName)
      if (filters.operation) q = q.eq('operation', filters.operation)
      if (filters.actorId) q = q.eq('actor_id', filters.actorId)
      if (filters.recordId) q = q.eq('record_id', filters.recordId)
      if (filters.since) q = q.gte('occurred_at', filters.since)
      if (filters.until) q = q.lte('occurred_at', filters.until)
      const { data, error, count } = await q
      if (error) throw error
      return {
        rows: (data as unknown as AuditLogRow[]) ?? [],
        count: count ?? 0,
      }
    },
  })
}

/** Returns the first broken link of the hash chain, or null if intact. */
export function useVerifyAuditChain(orgId: string | null | undefined) {
  return useQuery({
    queryKey: ['audit-log', 'verify-chain', orgId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('verify_audit_chain' as never, {
        org: orgId!,
      } as never)
      if (error) throw error
      const rows = data as unknown as {
        broken_at: string
        broken_id: string
        expected: string
        found: string
      }[]
      return rows[0] ?? null
    },
    enabled: !!orgId,
  })
}
