import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'
import { extractVariables } from '../lib/template'

export type EmailTemplate = Tables<'email_templates'>

export function useEmailTemplates(documentType?: string) {
  return useQuery({
    queryKey: ['email-templates', documentType ?? 'all'],
    queryFn: async (): Promise<EmailTemplate[]> => {
      let query = supabase
        .from('email_templates')
        .select('*')
        .order('document_type')
        .order('is_default', { ascending: false })
        .order('name')
      if (documentType) query = query.eq('document_type', documentType)
      const { data, error } = await query
      if (error) throw error
      return data
    },
  })
}

export function useDefaultTemplate(documentType: string | null | undefined) {
  return useQuery({
    queryKey: ['email-templates', 'default', documentType],
    queryFn: async (): Promise<EmailTemplate | null> => {
      const { data, error } = await supabase
        .from('email_templates')
        .select('*')
        .eq('document_type', documentType!)
        .eq('is_default', true)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!documentType,
  })
}

type UpsertInput = Omit<TablesInsert<'email_templates'>, 'variables_used'>

export function useCreateEmailTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: UpsertInput): Promise<EmailTemplate> => {
      const variables = Array.from(
        new Set([...extractVariables(input.subject), ...extractVariables(input.body)]),
      )
      const { data, error } = await supabase
        .from('email_templates')
        .insert({ ...input, variables_used: variables })
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useUpdateEmailTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: TablesUpdate<'email_templates'> & { id: string }): Promise<EmailTemplate> => {
      const next = { ...patch, updated_at: new Date().toISOString() }
      if (patch.subject != null || patch.body != null) {
        const subject = patch.subject ?? ''
        const body = patch.body ?? ''
        next.variables_used = Array.from(
          new Set([...extractVariables(subject), ...extractVariables(body)]),
        )
      }
      const { data, error } = await supabase
        .from('email_templates')
        .update(next)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

export function useDeleteEmailTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('email_templates').delete().eq('id', id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}

/**
 * Promote one template to "default" for its (org, doc_type) in a single
 * transaction-ish flow: demote the current default first, then promote.
 * The DB uses a partial UNIQUE index so a racing double-default insert
 * fails loudly rather than silently duplicating.
 */
export function useSetDefaultTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, documentType, orgId }: { id: string; documentType: string; orgId: string }) => {
      const { error: demoteErr } = await supabase
        .from('email_templates')
        .update({ is_default: false })
        .eq('organization_id', orgId)
        .eq('document_type', documentType)
        .eq('is_default', true)
      if (demoteErr) throw demoteErr

      const { error: promoteErr } = await supabase
        .from('email_templates')
        .update({ is_default: true })
        .eq('id', id)
      if (promoteErr) throw promoteErr
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['email-templates'] }),
  })
}
