import { useState } from 'react'
import { Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { WATCH_CATEGORIES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { useDeleteWatchEntry, useSaveWatchEntry, useWatchEntries, type WatchEntry } from '../hooks/use-watch'
import { WatchEntryForm, type WatchEntryFormData } from './WatchEntryForm'

const INDICATORS = { legale: [23], metiers: [24], pedagogique: [25], technologique: [25] }

export function WatchJournal() {
  const { profile } = useAuthContext()
  const { data: entries, isLoading, isError } = useWatchEntries()
  const saveEntry = useSaveWatchEntry()
  const deleteEntry = useDeleteWatchEntry()
  const [editing, setEditing] = useState<string | null>(null)
  const [category, setCategory] = useState('')

  const visible = (entries ?? []).filter((entry) => !category || entry.category === category)

  async function handleSubmit(data: WatchEntryFormData, entry?: WatchEntry) {
    if (!profile?.organization_id) return
    try {
      await saveEntry.mutateAsync({
        ...(entry && { id: entry.id }),
        organization_id: profile.organization_id,
        recorded_by: entry ? entry.recorded_by : profile.id,
        title: data.title,
        category: data.category,
        recorded_at: data.recorded_at,
        source: data.source || null,
        source_url: data.source_url || null,
        content: data.content || null,
        action_taken: data.action_taken || null,
        qualiopi_indicators: INDICATORS[data.category],
      })
      toast.success('Note de veille enregistrée')
      setEditing(null)
    } catch {
      toast.error('La note n’a pas été enregistrée')
    }
  }

  async function handleDelete(entry: WatchEntry) {
    if (!confirm(`Supprimer la note « ${entry.title} » ?`)) return
    try {
      await deleteEntry.mutateAsync(entry.id)
      toast.success('Note supprimée')
    } catch {
      toast.error('La note n’a pas été supprimée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-3 space-y-0 sm:flex-row sm:items-center">
        <CardTitle className="text-xl">Votre journal de veille</CardTitle>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
          <Select
            className="sm:w-56"
            aria-label="Filtrer par type de veille"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Tous les types</option>
            {Object.entries(WATCH_CATEGORIES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
          {editing !== 'new' && (
            <Button onClick={() => setEditing('new')}>
              <Plus className="mr-2 h-4 w-4" />
              Ajouter une note
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {editing === 'new' && (
          <div className="border-b pb-6">
            <WatchEntryForm
              onSubmit={(data) => handleSubmit(data)}
              onCancel={() => setEditing(null)}
              isSubmitting={saveEntry.isPending}
            />
          </div>
        )}
        {isLoading ? (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger le journal.</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {entries?.length
              ? 'Aucune note de ce type.'
              : 'Aucune note. Ajoutez un article lu, un webinaire suivi ou une réunion d’OPCO : c’est la preuve demandée par les indicateurs 23 à 25.'}
          </p>
        ) : (
          <ul className="divide-y">
            {visible.map((entry) => (
              <li key={entry.id} className="py-4 first:pt-0 last:pb-0">
                {editing === entry.id ? (
                  <WatchEntryForm
                    entry={entry}
                    onSubmit={(data) => handleSubmit(data, entry)}
                    onCancel={() => setEditing(null)}
                    isSubmitting={saveEntry.isPending}
                  />
                ) : (
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1 space-y-1 text-sm">
                      <p className="font-medium">{entry.title}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                        <Badge variant="secondary">{WATCH_CATEGORIES[entry.category]}</Badge>
                        <span>{formatDay(entry.recorded_at)}</span>
                        {entry.source_url ? (
                          <a href={entry.source_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                            {entry.source || 'Voir la source'}
                          </a>
                        ) : (
                          entry.source && <span>{entry.source}</span>
                        )}
                      </div>
                      {entry.content && <p className="whitespace-pre-wrap text-muted-foreground">{entry.content}</p>}
                      <p className="whitespace-pre-wrap">
                        <span className="font-medium">Exploitation : </span>
                        {entry.action_taken ?? <span className="text-destructive">à compléter</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="icon" aria-label={`Modifier ${entry.title}`} onClick={() => setEditing(entry.id)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Supprimer ${entry.title}`}
                        disabled={deleteEntry.isPending}
                        onClick={() => handleDelete(entry)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
