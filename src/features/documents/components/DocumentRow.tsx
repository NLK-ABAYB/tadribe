import { useState } from 'react'
import { Download, FileText, Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DOCUMENT_TYPES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { downloadDocument, useDeleteDocument } from '../hooks/use-documents'
import { formatFileSize } from '../lib/files'

interface DocumentRowProps {
  document: Tables<'documents'>
  canDelete?: boolean
  children?: React.ReactNode
}

export function DocumentRow({ document, canDelete, children }: DocumentRowProps) {
  const deleteDocument = useDeleteDocument()
  const [downloading, setDownloading] = useState(false)

  async function handleDownload() {
    setDownloading(true)
    try {
      await downloadDocument(document)
    } catch {
      toast.error('Ce fichier n’a pas pu être téléchargé')
    } finally {
      setDownloading(false)
    }
  }

  async function handleDelete() {
    if (!confirm(`Supprimer « ${document.title} » ? Le fichier sera perdu.`)) return
    try {
      await deleteDocument.mutateAsync(document)
      toast.success('Document supprimé')
    } catch {
      toast.error('Le document n’a pas été supprimé')
    }
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{document.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <Badge variant="outline">{DOCUMENT_TYPES[document.document_type]}</Badge>
          <span>{formatDay(document.created_at)}</span>
          <span>{formatFileSize(document.file_size)}</span>
          {children}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={handleDownload}
        disabled={downloading}
        aria-label={`Télécharger ${document.title}`}
      >
        {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
      </Button>
      {canDelete && (
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDelete}
          disabled={deleteDocument.isPending}
          aria-label={`Supprimer ${document.title}`}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </li>
  )
}
