import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import type { Tables } from '@/types/supabase'
import { ALERT_KINDS, useAlertPreferences, useSaveAlertPreferences, type AlertPreferences } from './use-alerts'

export function AlertSettingsPage() {
  const { profile, role } = useAuthContext()
  if (!profile || !role.isStaff) return null

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Mes alertes</h1>
        <p className="text-muted-foreground">Ces réglages ne concernent que vous, pas vos collègues.</p>
      </div>
      <Preferences profile={profile} />
    </div>
  )
}

function Preferences({ profile }: { profile: Tables<'profiles'> }) {
  const { data, isLoading } = useAlertPreferences(profile.id)
  if (isLoading) return <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
  if (!data) return <p className="text-sm text-destructive">Vos réglages n’ont pas pu être lus.</p>
  return <PreferencesForm profile={profile} initial={data} />
}

function PreferencesForm({ profile, initial }: { profile: Tables<'profiles'>; initial: AlertPreferences }) {
  const save = useSaveAlertPreferences(profile.id)
  const [frequency, setFrequency] = useState(initial.email_frequency)
  const [muted, setMuted] = useState(initial.muted)
  const [days, setDays] = useState<Record<string, string>>(() =>
    Object.fromEntries(ALERT_KINDS.flatMap(({ kind, days }) => (days ? [[kind, String(initial.days[kind] ?? days)]] : []))),
  )
  const kinds = ALERT_KINDS.filter((kind) => !kind.managersOnly || profile.role !== 'commercial')

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await save.mutateAsync({
        email_frequency: frequency,
        muted,
        days: Object.fromEntries(Object.entries(days).map(([kind, value]) => [kind, Number(value)])),
      })
      toast.success('Alertes enregistrées')
    } catch {
      toast.error('Vos réglages n’ont pas été enregistrés')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Résumé par email</CardTitle>
          <p className="text-sm text-muted-foreground">Envoyé le matin à {profile.email}</p>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="frequency">Fréquence</Label>
          <Select id="frequency" value={frequency} onChange={(event) => setFrequency(event.target.value)}>
            <option value="jamais">Jamais</option>
            <option value="hebdomadaire">Chaque lundi</option>
            <option value="quotidien">Chaque lundi, et les autres jours s’il y a du nouveau</option>
          </Select>
          <p className="text-xs text-muted-foreground">Aucun email le week-end, ni quand il n’y a rien à traiter.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ce qui vous est signalé</CardTitle>
          <p className="text-sm text-muted-foreground">Dans la cloche, sur l’accueil et dans l’email.</p>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {kinds.map(({ kind, title, locked, days: notice }) => {
              const active = locked || !muted.includes(kind)
              return (
                <li key={kind} className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
                  <label className="flex items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 shrink-0 accent-primary"
                      checked={active}
                      disabled={locked}
                      onChange={() => setMuted(active ? [...muted, kind] : muted.filter((other) => other !== kind))}
                    />
                    <span>
                      {title}
                      {locked && <span className="text-muted-foreground"> (toujours active)</span>}
                    </span>
                  </label>
                  {notice && active && (
                    <span className="ml-7 flex items-center gap-2 text-sm text-muted-foreground">
                      <Input
                        type="number"
                        min={1}
                        max={365}
                        required
                        aria-label={`${title} : jours avant`}
                        className="h-9 w-20"
                        value={days[kind]}
                        onChange={(event) => setDays({ ...days, [kind]: event.target.value })}
                      />
                      jours avant
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </CardContent>
      </Card>

      <Button type="submit" disabled={save.isPending}>
        {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Enregistrer
      </Button>
    </form>
  )
}
