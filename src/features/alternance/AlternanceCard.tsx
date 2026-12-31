import { useState } from 'react'
import { Download, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthContext } from '@/features/auth/auth-context'
import { useUpdateSession } from '@/features/sessions/hooks/use-sessions'
import { downloadBlob } from '@/lib/download'
import type { Json } from '@/types/supabase'
import {
  conflictingWeeks, countKinds, nextKind, readCalendar, regularWeeks, sessionWeeks, weekLabel, weeksFromSlots,
  type AlternanceCalendar,
} from './calendar'
import { WeekGrid } from './WeekGrid'

interface AlternanceCardProps {
  session: { id: string; start_date: string; end_date: string; alternance_calendar: Json | null }
  formation: string
  /** Jours des séances. Fournis, ils permettent de modifier le calendrier. */
  slotDays?: string[]
  editable?: boolean
}

export function AlternanceCard({ session, formation, slotDays = [], editable = false }: AlternanceCardProps) {
  const { organization } = useAuthContext()
  const updateSession = useUpdateSession()
  const [draft, setDraft] = useState<AlternanceCalendar | null>(null)
  const [rhythm, setRhythm] = useState({ centre: '1', company: '3' })
  const saved = readCalendar(session.alternance_calendar)
  const weeks = sessionWeeks(session.start_date, session.end_date)

  if (!saved && !editable) return null

  const shown = draft ?? saved
  const totals = shown && countKinds(weeks, shown.weeks)
  const conflicts = shown && editable ? conflictingWeeks(shown.weeks, slotDays).filter((week) => weeks.includes(week)) : []
  const missing = shown ? weeks.filter((week) => !shown.weeks[week]).length : 0

  function applyRhythm() {
    const centre = Number(rhythm.centre)
    const company = Number(rhythm.company)
    if (!Number.isInteger(centre) || !Number.isInteger(company) || centre < 1 || company < 1) {
      toast.error('Indiquez un nombre de semaines d’au moins 1')
      return
    }
    setDraft((d) => ({ note: d?.note ?? '', weeks: regularWeeks(weeks, centre, company) }))
  }

  async function handleSave() {
    if (!draft) return
    // Une session raccourcie ne garde pas les semaines qui n'en font plus partie.
    const kept = Object.fromEntries(Object.entries(draft.weeks).filter(([week]) => weeks.includes(week)))
    if (Object.keys(kept).length === 0) {
      toast.error('Choisissez au moins une semaine')
      return
    }
    try {
      await updateSession.mutateAsync({ id: session.id, alternance_calendar: { weeks: kept, note: draft.note.trim() } })
      toast.success('Calendrier enregistré')
      setDraft(null)
    } catch {
      toast.error('Le calendrier n’a pas été enregistré')
    }
  }

  async function handleDownload() {
    if (!saved || !organization) return
    try {
      const { calendarBlob } = await import('./calendar-pdf')
      downloadBlob(
        await calendarBlob(organization, { formation, start: session.start_date, end: session.end_date, calendar: saved }),
        'calendrier-alternance.pdf',
      )
    } catch {
      toast.error('Le PDF n’a pas pu être créé')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base">Calendrier de l’alternance</CardTitle>
        {!draft && (
          <div className="flex flex-wrap gap-2">
            {saved && organization && (
              <Button size="sm" variant="outline" onClick={handleDownload}>
                <Download className="mr-2 h-4 w-4" />
                PDF
              </Button>
            )}
            {editable && (
              <Button size="sm" variant="outline" onClick={() => setDraft(saved ?? { weeks: {}, note: '' })}>
                <Pencil className="mr-2 h-4 w-4" />
                {saved ? 'Modifier' : 'Créer'}
              </Button>
            )}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-5">
        {draft && (
          <div className="space-y-4 rounded-lg border p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-2">
                <Label htmlFor="rhythm-centre">Semaines au centre</Label>
                <Input
                  id="rhythm-centre" type="number" min={1} className="w-28" value={rhythm.centre}
                  onChange={(event) => setRhythm({ ...rhythm, centre: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rhythm-company">puis en entreprise</Label>
                <Input
                  id="rhythm-company" type="number" min={1} className="w-28" value={rhythm.company}
                  onChange={(event) => setRhythm({ ...rhythm, company: event.target.value })}
                />
              </div>
              <Button type="button" variant="outline" onClick={applyRhythm}>Appliquer ce rythme</Button>
              {slotDays.length > 0 && (
                <Button
                  type="button" variant="outline"
                  onClick={() => setDraft({ ...draft, weeks: weeksFromSlots(weeks, slotDays) })}
                >
                  Partir des séances prévues
                </Button>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="alternance-note">Précisions</Label>
              <Input
                id="alternance-note" maxLength={300} value={draft.note}
                placeholder="Exemple : au centre le lundi et le mardi les semaines partagées"
                onChange={(event) => setDraft({ ...draft, note: event.target.value })}
              />
            </div>
            <p className="text-sm text-muted-foreground">Cliquez sur une semaine pour changer le lieu.</p>
          </div>
        )}

        {shown ? (
          <>
            {!draft && shown.note && <p className="text-sm">{shown.note}</p>}
            <WeekGrid
              weeks={weeks}
              calendar={shown.weeks}
              onToggle={draft ? (week) => setDraft({ ...draft, weeks: { ...draft.weeks, [week]: nextKind(draft.weeks[week]) } }) : undefined}
            />
            {totals && (
              <p className="text-sm text-muted-foreground">
                {totals.centre} semaine{totals.centre > 1 ? 's' : ''} au centre, {totals.entreprise} en entreprise
                {totals.mixte > 0 && `, ${totals.mixte} partagée${totals.mixte > 1 ? 's' : ''}`}
                {totals.conges > 0 && `, ${totals.conges} de fermeture`}
                {missing > 0 && `, ${missing} à définir`}
              </p>
            )}
            {conflicts.length > 0 && (
              <p className="text-sm text-destructive">
                Des séances sont prévues des semaines où l’apprenti n’est pas au centre : {conflicts.map(weekLabel).join(', ')}.
              </p>
            )}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Indiquez les semaines au centre et en entreprise. L’apprenti et son entreprise verront ce calendrier dans leur espace.
          </p>
        )}

        {draft && (
          <div className="flex flex-wrap gap-2">
            <Button onClick={handleSave} disabled={updateSession.isPending}>Enregistrer</Button>
            <Button variant="outline" onClick={() => setDraft(null)}>Annuler</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
