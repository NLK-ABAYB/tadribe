import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { sha256Hex } from '../lib/sha256'
import type { DocumentSealRow, DocumentSealType, VerifyDocumentSealResponse } from '../lib/types'

export interface SealInput {
  organizationId: string
  documentType: DocumentSealType
  documentId: string
  blob: Blob
  sealedBy?: string | null
}

/**
 * Compute the SHA-256 of the blob and insert a document_seal row.
 * Returns the created seal (with verification_token).
 */
export function useSealDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      organizationId,
      documentType,
      documentId,
      blob,
      sealedBy,
    }: SealInput): Promise<DocumentSealRow> => {
      const fileHash = await sha256Hex(blob)
      const { data, error } = await supabase
        // document_seals n'est pas encore dans les types générés : cast manuel.
        .from('document_seals' as never)
        .insert({
          organization_id: organizationId,
          document_type: documentType,
          document_id: documentId,
          file_hash: fileHash,
          file_size: blob.size,
          sealed_by: sealedBy ?? null,
        } as never)
        .select()
        .single()
      if (error) throw error
      return data as unknown as DocumentSealRow
    },
    onSuccess: (seal) => {
      queryClient.invalidateQueries({
        queryKey: ['document-seals', seal.document_type, seal.document_id],
      })
    },
  })
}

/** Latest seal for a given (document_type, document_id). */
export function useLatestDocumentSeal(
  documentType: DocumentSealType | undefined,
  documentId: string | undefined,
) {
  return useQuery({
    queryKey: ['document-seals', documentType, documentId],
    queryFn: async (): Promise<DocumentSealRow | null> => {
      const { data, error } = await supabase
        .from('document_seals' as never)
        .select('*')
        .eq('document_type', documentType!)
        .eq('document_id', documentId!)
        .order('sealed_at', { ascending: false })
        .limit(1)
      if (error) throw error
      return ((data as unknown as DocumentSealRow[])[0] ?? null)
    },
    enabled: !!documentType && !!documentId,
  })
}

/** Public verification RPC — anyone can call it. */
export async function verifyDocumentSeal(
  token: string,
  submittedHash: string,
): Promise<VerifyDocumentSealResponse> {
  const { data, error } = await supabase.rpc('verify_document_seal' as never, {
    token,
    submitted_hash: submittedHash,
  } as never)
  if (error) throw error
  return data as unknown as VerifyDocumentSealResponse
}
