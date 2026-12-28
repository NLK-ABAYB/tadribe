import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

export type SignatureRequest = Tables<'signature_requests'>

export interface Signatory {
  first_name: string
  last_name: string
  email: string
  phone?: string | null
  role?: 'signer' | 'witness'
  signed_at?: string | null
  status?: 'pending' | 'signed' | 'declined'
}

/**
 * All signature requests for a given document (devis, convention, etc.).
 * Returned most-recent-first so the UI shows the live attempt on top.
 */
export function useSignatureRequestsForDocument(
  documentType: string | null | undefined,
  documentId: string | null | undefined,
) {
  return useQuery({
    queryKey: ['signature-requests', documentType, documentId],
    queryFn: async (): Promise<SignatureRequest[]> => {
      const { data, error } = await supabase
        .from('signature_requests')
        .select('*')
        .eq('document_type', documentType!)
        .eq('document_id', documentId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!documentType && !!documentId,
  })
}

/**
 * Creates a signature request in `draft` status. The edge function
 * `request-signature` (when configured with a provider API key) picks it
 * up, calls the provider, flips the status to `pending` and stores
 * `provider_request_id`. Without the function/key, the row stays `draft`
 * and the UI shows a helpful "provider not configured" line.
 */
export function useCreateSignatureRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: TablesInsert<'signature_requests'>): Promise<SignatureRequest> => {
      const { data, error } = await supabase
        .from('signature_requests')
        .insert(input)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (row) => {
      qc.invalidateQueries({
        queryKey: ['signature-requests', row.document_type, row.document_id],
      })
    },
  })
}

export function useUpdateSignatureRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: TablesUpdate<'signature_requests'> & { id: string }): Promise<SignatureRequest> => {
      const { data, error } = await supabase
        .from('signature_requests')
        .update(patch)
        .eq('id', id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (row) => {
      qc.invalidateQueries({
        queryKey: ['signature-requests', row.document_type, row.document_id],
      })
    },
  })
}
