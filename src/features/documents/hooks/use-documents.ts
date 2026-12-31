import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Enums, Tables } from '@/types/supabase'
import { downloadName, extensionOf, mimeTypeOf } from '../lib/files'

type Document = Tables<'documents'>

export type DocumentLink = Partial<
  Pick<Document, 'session_id' | 'enrollment_id' | 'beneficiary_id' | 'company_id' | 'trainer_id' | 'funding_dossier_id' | 'subcontractor_id' | 'partnership_id'>
>

export interface DocumentWithLinks extends Document {
  sessions: { code: string | null; formations: { title: string } | null } | null
  beneficiaries: { first_name: string; last_name: string } | null
  companies: { name: string } | null
  trainers: { first_name: string; last_name: string } | null
  subcontractors: { name: string } | null
}

export function useDocuments(filter?: DocumentLink) {
  return useQuery({
    queryKey: ['documents', filter ?? {}],
    queryFn: async () => {
      let query = supabase
        .from('documents')
        .select(`
          *,
          sessions:session_id (code, formations:formation_id (title)),
          beneficiaries:beneficiary_id (first_name, last_name),
          companies:company_id (name),
          trainers:trainer_id (first_name, last_name),
          subcontractors:subcontractor_id (name)
        `)
        .order('created_at', { ascending: false })
      for (const [column, value] of Object.entries(filter ?? {})) {
        if (value) query = query.eq(column as keyof DocumentLink, value)
      }
      const { data, error } = await query
      if (error) throw error
      return data as unknown as DocumentWithLinks[]
    },
  })
}

/** Puts a file in the private bucket and returns its path. */
export async function storeFile(organizationId: string, file: File): Promise<string> {
  const path = `${organizationId}/${crypto.randomUUID()}.${extensionOf(file.name)}`
  const { error } = await supabase.storage
    .from('documents')
    .upload(path, file, { contentType: mimeTypeOf(file.name) })
  if (error) throw error
  return path
}

export interface UploadDocumentArgs {
  file: File
  title: string
  document_type: Enums<'document_type'>
  organization_id: string
  uploaded_by: string
  link?: DocumentLink
}

export function useUploadDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ file, link, ...values }: UploadDocumentArgs) => {
      const id = crypto.randomUUID()
      const path = await storeFile(values.organization_id, file)
      const { error } = await supabase
        .from('documents')
        .insert({ id, ...values, ...link, file_url: path, file_size: file.size, mime_type: mimeTypeOf(file.name) })
      if (error) {
        await supabase.storage.from('documents').remove([path])
        throw error
      }
      return id
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

/** The file goes first: if that fails, the document stays listed and can be deleted again. */
export function useDeleteDocument() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (document: Pick<Document, 'id' | 'file_url'>) => {
      const { error: storageError } = await supabase.storage.from('documents').remove([document.file_url])
      if (storageError) throw storageError
      const { error } = await supabase.from('documents').delete().eq('id', document.id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

/** The bucket is private: each download goes through a link valid for one minute. */
export async function downloadDocument(document: { title: string; file_url: string }) {
  const { data, error } = await supabase.storage
    .from('documents')
    .createSignedUrl(document.file_url, 60, { download: downloadName(document) })
  if (error) throw error
  window.location.assign(data.signedUrl)
}
