import { useState } from 'react'
import { ExternalLink, Loader2, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import {
  useLastWatchRun,
  useStartWatch,
  useWatchSuggestions,
  type WatchSuggestion,
} from '@/features/ai/hooks/use-ai'
import { WATCH_CATEGORIES } from '@/lib/constants'
import { daysBetween, formatDay, toIsoDay } from '@/lib/dates'
import { useSaveWatchEntry, useWatchEntries } from '../hooks/use-watch'
import { toWatchEntry } from '../lib/watch-entry'
import { WatchEntryForm, type WatchEntryFormData } from './WatchEntryForm'

/** The server refuses a new search before this delay. */
const SEARCH_EVERY_DAYS = 6

export function WatchSuggestions() {
  const { profile, role } = useAuthContext()
  const { data: run } = useLastWatchRun()
  const { data: suggestions, isLoading, isError } = useWatchSuggestions()
  const { data: entries } = useWatchEntries()
  const start = useStartWatch()
  const saveEntry = useSaveWatchEntry()
  const [adding, setAdding] = useState<string | null>(null)

  const recorded = new Set((entries ?? []).map((entry) => entry.source_url))
  const visible = (suggestions ?? []).filter((item) => !recorded.has(item.source_url))
  const lastDay = run ? toIsoDay(new Date(run.created_at)) : null
  const canSearch =
    (role.isAdmin || profile?.role === 'gestionnaire') &&
    run !== undefined &&
    !run?.running &&
    (!lastDay || run?.failed || daysBetween(lastDay, toIsoDay(new Date())) > SEARCH_EVERY_DAYS)

  async function handleStart() {
    try {
      await start.mutateAsync()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La recherche n’a pas démarré')
    }
  }

  async function handleAdd(data: WatchEntryFormData) {
    if (!profile?.organization_id) return
    try {
      await saveEntry.mutateAsync({
        ...toWatchEntry(data),
        organization_id: profile.organization_id,
        recorded_by: profile.id,
      })
      toast.success('Ajouté à votre journal')
      setAdding(null)
    } catch {
      toast.error('La note n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-3 space-y-0 sm:flex-row sm:items-start">
        <div className="space-y-1">
          <CardTitle className="text-xl">Nouveautés repérées</CardTitle>
          <p className="text-sm text-muted-foreground">
            Recherche faite par une IA chaque mois sur les sites officiels et Centre Inffo. Ouvrez la source avant de
            vous y fier.
            {lastDay && run?.status === 'done' && ` Dernière recherche le ${formatDay(lastDay)}.`}
          </p>
        </div>
        {canSearch && (
          <Button variant="outline" onClick={handleStart} disabled={start.isPending} className="shrink-0">
            {start.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            Chercher maintenant
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {run?.running && (
          <p className="flex items-center gap-2 text-sm" role="status">
            <Loader2 className="h-4 w-4 animate-spin" />
            Recherche en cours, comptez quelques minutes. Vous pouvez quitter la page.
          </p>
        )}
        {run?.failed && <p className="text-sm text-destructive">La dernière recherche n’a pas abouti.</p>}
        {isLoading ? (
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les nouveautés.</p>
        ) : visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {suggestions?.length ? 'Tout est déjà dans votre journal.' : 'Aucune nouveauté pour le moment.'}
          </p>
        ) : (
          <ul className="divide-y">
            {visible.map((item) => (
              <li key={item.id} className="py-4 first:pt-0 last:pb-0">
                {adding === item.id ? (
                  <WatchEntryForm
                    entry={toDraft(item)}
                    onSubmit={handleAdd}
                    onCancel={() => setAdding(null)}
                    isSubmitting={saveEntry.isPending}
                  />
                ) : (
                  <SuggestionRow item={item} onAdd={() => setAdding(item.id)} />
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

/** "Ce que cela change pour vous" stays empty: only the organization can say it. */
function toDraft(item: WatchSuggestion) {
  return {
    title: item.title,
    category: item.category,
    source: item.source,
    source_url: item.source_url,
    content: item.summary,
  }
}

function SuggestionRow({ item, onAdd }: { item: WatchSuggestion; onAdd: () => void }) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-medium">{item.title}</p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
        <Badge variant="secondary">{WATCH_CATEGORIES[item.category]}</Badge>
        {item.published_on && <span>{formatDay(item.published_on)}</span>}
        <a
          href={item.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-primary hover:underline"
        >
          {item.source} <ExternalLink className="h-3 w-3" />
        </a>
      </div>
      <p className="text-muted-foreground">{item.summary}</p>
      {item.advice && (
        <p>
          <span className="font-medium">À vérifier : </span>
          {item.advice}
        </p>
      )}
      <Button size="sm" variant="outline" onClick={onAdd} aria-label={`Ajouter au journal : ${item.title}`}>
        <Plus className="mr-2 h-4 w-4" />
        Ajouter au journal
      </Button>
    </div>
  )
}
