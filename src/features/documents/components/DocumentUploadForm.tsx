import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { DOCUMENT_TYPES } from '@/lib/constants'
import { useAuthContext } from '@/features/auth/auth-context'
import type { Enums } from '@/types/supabase'
import { useUploadDocument, type DocumentLink } from '../hooks/use-documents'
import { ACCEPTED_FILES, fileProblem } from '../lib/files'

interface DocumentUploadFormProps {
  link?: DocumentLink
  defaultType?: Enums<'document_type'>
  onDone: () => void
}

export function DocumentUploadForm({ link, defaultType = 'autre', onDone }: DocumentUploadFormProps) {
  const { profile } = useAuthContext()
  const uploadDocument = useUploadDocument()
  const fieldId = useId()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<Enums<'document_type'>>(defaultType)
  const problem = file && fileProblem(file)

  function handleFile(next: File | null) {
    setFile(next)
    if (next && !title.trim()) setTitle(next.name.replace(/\.[^.]+$/, ''))
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!file || problem || !profile?.organization_id) return
    try {
      await uploadDocument.mutateAsync({
        file,
        title: title.trim() || file.name,
        document_type: type,
        organization_id: profile.organization_id,
        uploaded_by: profile.id,
        link,
      })
      toast.success('Document ajouté')
      onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le document n’a pas été ajouté')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="space-y-2">
        <Label htmlFor={`${fieldId}-file`}>Fichier *</Label>
        <Input
          id={`${fieldId}-file`}
          type="file"
          accept={ACCEPTED_FILES}
          required
          onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
        />
        <p className={problem ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}>
          {problem ?? 'PDF, image ou fichier Office, 20 Mo maximum'}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-title`}>Titre</Label>
          <Input id={`${fieldId}-title`} value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-type`}>Type</Label>
          <Select
            id={`${fieldId}-type`}
            value={type}
            onChange={(event) => setType(event.target.value as Enums<'document_type'>)}
          >
            {Object.entries(DOCUMENT_TYPES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!file || !!problem || uploadDocument.isPending}>
          {uploadDocument.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Ajouter
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
