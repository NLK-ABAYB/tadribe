import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay } from '@/lib/dates'
import { useSaveSupportAction, useSupportActions, type ActionKind, type SupportAction } from './use-support'

const TEXTS: Record<ActionKind, { title: string; empty: string }> = {
  accompagnement: {
    title: 'Projets et aides aux apprentis (Ind. 14)',
    empty: 'Notez ici vos projets citoyens, sportifs ou culturels, les aides au logement, au transport ou à la santé.',
  },
  insertion: {
    title: 'Actions pour l’emploi et la poursuite d’études (Ind. 29)',
    empty: 'Notez ici vos ateliers CV, forums, visites d’entreprises et échanges avec France Travail ou les branches.',
  },
}

export function ActionsCard({ kind }: { kind: ActionKind }) {
  const { profile } = useAuthContext()
  const { data: actions, isLoading, isError } = useSupportActions(kind)
  const saveAction = useSaveSupportAction()
  const [editing, setEditing] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name)).trim() || null
    const title = text('title')
    if (!title) {
      toast.error('Donnez un nom à l’action')
      return
    }
    try {
      await saveAction.mutateAsync({
        ...(id && { id }),
        organization_id: profile.organization_id,
        kind,
        title,
        action_date: String(values.get('action_date')),
        partners: text('partners'),
        description: text('description'),
      })
      toast.success('Action enregistrée')
      setEditing(null)
    } catch {
      toast.error('L’action n’a pas été enregistrée')
    }
  }

  const form = (action?: SupportAction) => (
    <form onSubmit={(event) => handleSubmit(event, action?.id)} className="space-y-4 rounded-lg border p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`${kind}-title`}>Action *</Label>
          <Input id={`${kind}-title`} name="title" required defaultValue={action?.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${kind}-date`}>Date *</Label>
          <Input id={`${kind}-date`} name="action_date" type="date" required defaultValue={action?.action_date} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${kind}-partners`}>Partenaires et intervenants</Label>
        <Input id={`${kind}-partners`} name="partners" defaultValue={action?.partners ?? ''} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${kind}-description`}>Déroulement et participants</Label>
        <Textarea id={`${kind}-description`} name="description" defaultValue={action?.description ?? ''} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saveAction.isPending}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={() => setEditing(null)}>Annuler</Button>
      </div>
    </form>
  )

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">{TEXTS[kind].title}</CardTitle>
        {!editing && (
          <Button size="sm" variant="outline" onClick={() => setEditing('new')}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {editing === 'new' && form()}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les actions.</p>
        ) : actions?.length ? (
          <ul className="divide-y text-sm">
            {actions.map((action) =>
              editing === action.id ? (
                <li key={action.id} className="py-3">{form(action)}</li>
              ) : (
                <li key={action.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0 space-y-1">
                    <p className="font-medium">{action.title}</p>
                    <p className="text-muted-foreground">
                      {formatDay(action.action_date)}
                      {action.partners && `, avec ${action.partners}`}
                    </p>
                    {action.description && <p className="whitespace-pre-wrap">{action.description}</p>}
                  </div>
                  {!editing && (
                    <Button size="sm" variant="ghost" onClick={() => setEditing(action.id)}>Modifier</Button>
                  )}
                </li>
              ),
            )}
          </ul>
        ) : (
          editing !== 'new' && <p className="text-sm text-muted-foreground">{TEXTS[kind].empty}</p>
        )}
      </CardContent>
    </Card>
  )
}
