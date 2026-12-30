import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'

export type DocumentType = 'devis' | 'convention' | 'facture' | 'certificat' | 'convocation' | 'emargement'

export type DocumentEmail = Tables<'document_emails'>

export interface SendDocumentEmailArgs {
  document_type: DocumentType
  document_id: string
  to: string
  cc?: string
  subject: string
  body: string
  pdf_blob: Blob
  pdf_filename: string
  /**
   * If given, the edge function loads the template and interpolates subject + body
   * with `variables`. subject + body passed here are then IGNORED.
   */
  template_id?: string
  variables?: Record<string, unknown>
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer()
  const bytes = new Uint8Array(buf)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

export function useSendDocumentEmail() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (args: SendDocumentEmailArgs) => {
      const pdf_base64 = await blobToBase64(args.pdf_blob)
      const { data, error } = await supabase.functions.invoke<{
        ok: boolean
        resend_id: string | null
        tracking_id?: string
      }>('send-document-email', {
        body: {
          document_type: args.document_type,
          document_id: args.document_id,
          to: args.to,
          cc: args.cc ?? undefined,
          subject: args.subject,
          body: args.body,
          pdf_base64,
          pdf_filename: args.pdf_filename,
          template_id: args.template_id ?? undefined,
          variables: args.variables ?? undefined,
        },
      })
      if (error instanceof FunctionsHttpError) {
        const answer = await error.context.json().catch(() => null)
        throw new Error(answer?.error ? `Email non envoyé : ${answer.error}` : 'L’email n’a pas pu être envoyé')
      }
      if (error) throw new Error('Le service d’envoi ne répond pas')
      return data
    },
    // Failed sends are logged too, so the history is refreshed either way.
    onSettled: (_data, _error, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['document-emails', variables.document_type, variables.document_id],
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotes'] })
      queryClient.invalidateQueries({ queryKey: ['conventions'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      queryClient.invalidateQueries({ queryKey: ['enrollments'] })
    },
  })
}

export function useDocumentEmails(documentType: DocumentType, documentId: string | undefined) {
  return useQuery({
    queryKey: ['document-emails', documentType, documentId],
    queryFn: async (): Promise<DocumentEmail[]> => {
      const { data, error } = await supabase
        .from('document_emails')
        .select('*')
        .eq('document_type', documentType)
        .eq('document_id', documentId!)
        .order('sent_at', { ascending: false })
      if (error) throw error
      return data
    },
    enabled: !!documentId,
  })
}
