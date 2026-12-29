import { useId, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { useFormations } from '@/features/catalogue/hooks/use-formations'
import { ACCEPTED_FILES, fileProblem } from '@/features/documents/lib/files'
import { RESOURCE_TYPES } from '@/lib/constants'
import type { Tables } from '@/types/supabase'
import { useSaveResource } from '../hooks/use-resources'

interface ResourceFormProps {
  resource?: Tables<'pedagogical_resources'>
  /** Set when the form belongs to one formation: the choice is then hidden. */
  formationId?: string
  onDone: () => void
}

export function ResourceForm({ resource, formationId, onDone }: ResourceFormProps) {
  const { profile } = useAuthContext()
  const { data: formations } = useFormations()
  const saveResource = useSaveResource()
  const fieldId = useId()
  const [source, setSource] = useState<'file' | 'link'>(resource?.link_url ? 'link' : 'file')
  const [file, setFile] = useState<File | null>(null)
  const [formation, setFormation] = useState(resource?.formation_id ?? formationId ?? '')
  const problem = file && fileProblem(file)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id || problem) return
    const values = new FormData(event.currentTarget)
    const isLink = source === 'link'
    try {
      await saveResource.mutateAsync({
        ...(resource ? { id: resource.id } : { created_by: profile.id, file: isLink ? null : file }),
        organization_id: profile.organization_id,
        title: String(values.get('title')).trim(),
        resource_type: String(values.get('type')),
        formation_id: formation || null,
        link_url: isLink ? String(values.get('link')).trim() : null,
        is_public: values.has('shared'),
      })
      toast.success('Ressource enregistrée')
      onDone()
    } catch {
      toast.error('La ressource n’a pas été enregistrée')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-title`}>Titre *</Label>
          <Input id={`${fieldId}-title`} name="title" required pattern=".*\S.*" defaultValue={resource?.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-type`}>Type</Label>
          <Select id={`${fieldId}-type`} name="type" defaultValue={resource?.resource_type ?? 'support'}>
            {Object.entries(RESOURCE_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
        {!resource && (
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-source`}>Contenu</Label>
            <Select id={`${fieldId}-source`} value={source} onChange={(e) => setSource(e.target.value as 'file' | 'link')}>
              <option value="file">Fichier</option>
              <option value="link">Lien vers un site</option>
            </Select>
          </div>
        )}
        {source === 'link' ? (
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-link`}>Adresse du lien *</Label>
            <Input
              id={`${fieldId}-link`}
              name="link"
              type="url"
              required
              pattern="https?://.+"
              placeholder="https://"
              defaultValue={resource?.link_url ?? ''}
            />
          </div>
        ) : !resource && (
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-file`}>Fichier *</Label>
            <Input
              id={`${fieldId}-file`}
              type="file"
              required
              accept={ACCEPTED_FILES}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className={problem ? 'text-sm text-destructive' : 'text-xs text-muted-foreground'}>
              {problem ?? 'PDF, image ou fichier Office, 20 Mo maximum'}
            </p>
          </div>
        )}
        {!formationId && (
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-formation`}>Formation</Label>
            <Select id={`${fieldId}-formation`} value={formation} onChange={(e) => setFormation(e.target.value)}>
              <option value="">Toutes les formations</option>
              {formations?.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
            </Select>
          </div>
        )}
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="shared" className="mt-0.5 h-4 w-4 shrink-0" defaultChecked={resource?.is_public ?? false} />
        {formation
          ? 'Partager avec les apprenants inscrits à cette formation'
          : 'Partager avec tous les apprenants de l’organisme'}
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!!problem || saveResource.isPending}>
          {saveResource.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
