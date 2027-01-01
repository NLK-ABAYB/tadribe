import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { checkPlan } from '@/features/billing/use-billing'
import { blobToBase64 } from '@/features/shared/hooks/use-send-document-email'
import type { Enums, Tables } from '@/types/supabase'
import type { Signatory } from '../../../../supabase/functions/request-signature/docusign'

export type { Signatory }
export type SignatureRequest = Tables<'signature_requests'>
export type SignableType = 'devis' | 'convention' | 'contrat'
export type SignatureStatus = Enums<'signature_status'>

export const OPEN_STATUSES: SignatureStatus[] = ['draft', 'pending', 'in_progress']

/** Most recent first. */
export function useSignatureRequests(documentType: SignableType, documentId: string | null) {
  return useQuery({
    enabled: documentId !== null,
    queryKey: ['signature-requests', documentType, documentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('signature_requests')
        .select('*')
        .eq('document_type', documentType)
        .eq('document_id', documentId!)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

async function callSignature(body: Record<string, unknown>): Promise<SignatureStatus> {
  const { data, error } = await supabase.functions.invoke<{ status: SignatureStatus }>('request-signature', { body })
  if (error instanceof FunctionsHttpError) {
    const answer = await error.context.json().catch(() => null)
    throw new Error(answer?.error ?? 'La demande n’a pas pu aboutir')
  }
  if (error || !data) throw new Error('Le service de signature ne répond pas')
  return data.status
}

/** Requests are only written by the edge function; signing also changes the quote, convention or enrollment. */
function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    for (const key of ['signature-requests', 'quotes', 'conventions', 'documents', 'enrollments']) {
      queryClient.invalidateQueries({ queryKey: [key] })
    }
  }
}

export interface SendForSignatureArgs {
  documentType: SignableType
  documentId: string
  documentName: string
  pdf: Blob
  signatories: Signatory[]
}

export function useSendForSignature() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: async ({ documentType, documentId, documentName, pdf, signatories }: SendForSignatureArgs) => {
      await checkPlan('signature')
      return callSignature({
        action: 'send',
        document_type: documentType,
        document_id: documentId,
        document_name: documentName,
        pdf_base64: await blobToBase64(pdf),
        signatories,
      })
    },
    onSettled: refresh,
  })
}

export function useUpdateSignature() {
  const refresh = useRefresh()
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'sync' | 'cancel' }) =>
      callSignature({ action, request_id: id }),
    onSettled: refresh,
  })
}
