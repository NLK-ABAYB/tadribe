import { useState } from 'react'
import { Download, ExternalLink, FileText, Link2, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuthContext } from '@/features/auth/auth-context'
import { downloadDocument } from '@/features/documents/hooks/use-documents'
import { RESOURCE_TYPES } from '@/lib/constants'
import { useDeleteResource, type ResourceWithFormation } from '../hooks/use-resources'
import { ResourceForm } from './ResourceForm'

interface ResourceListProps {
  resources: ResourceWithFormation[]
  /** Set when the list belongs to one formation. */
  formationId?: string
}

export function ResourceList({ resources, formationId }: ResourceListProps) {
  const { role } = useAuthContext()
  const deleteResource = useDeleteResource()
  const [editing, setEditing] = useState<string | null>(null)

  async function handleDownload(resource: ResourceWithFormation) {
    try {
      await downloadDocument({ title: resource.title, file_url: resource.file_url! })
    } catch {
      toast.error('Ce fichier n’a pas pu être téléchargé')
    }
  }

  async function handleDelete(resource: ResourceWithFormation) {
    if (!confirm(`Supprimer « ${resource.title} » ?${resource.file_url ? ' Le fichier sera perdu.' : ''}`)) return
    try {
      await deleteResource.mutateAsync(resource)
      toast.success('Ressource supprimée')
    } catch {
      toast.error('La ressource n’a pas été supprimée')
    }
  }

  return (
    <ul className="divide-y">
      {resources.map((resource) =>
        editing === resource.id ? (
          <li key={resource.id} className="py-3">
            <ResourceForm resource={resource} formationId={formationId} onDone={() => setEditing(null)} />
          </li>
        ) : (
          <li key={resource.id} className="flex items-center gap-3 py-3">
            {resource.link_url ? (
              <Link2 className="h-5 w-5 shrink-0 text-muted-foreground" />
            ) : (
              <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
            )}
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium">{resource.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <Badge variant="outline">
                  {RESOURCE_TYPES[resource.resource_type as keyof typeof RESOURCE_TYPES] ?? RESOURCE_TYPES.autre}
                </Badge>
                {!formationId && <span>{resource.formations?.title ?? 'Toutes les formations'}</span>}
                {role.isStaff && <span>{resource.is_public ? 'Visible par les apprenants' : 'Équipe et formateurs'}</span>}
              </div>
            </div>
            <div className="flex shrink-0">
              {resource.link_url ? (
                <a
                  href={resource.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Ouvrir ${resource.title}`}
                  className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <Button variant="ghost" size="icon" aria-label={`Télécharger ${resource.title}`} onClick={() => handleDownload(resource)}>
                  <Download className="h-4 w-4" />
                </Button>
              )}
              {role.isStaff && (
                <Button variant="ghost" size="icon" aria-label={`Modifier ${resource.title}`} onClick={() => setEditing(resource.id)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {role.isAdmin && (
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={deleteResource.isPending}
                  aria-label={`Supprimer ${resource.title}`}
                  onClick={() => handleDelete(resource)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </li>
        ),
      )}
    </ul>
  )
}
