import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Loader2, MapPin, User, Calendar, Clock, Users, Video, ClipboardCheck, ClipboardList, FileText, Pencil, X, CalendarPlus, Copy } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { useHasApprentices, useSession, useUpdateSession } from '../hooks/use-sessions'
import { useSessionSlots } from '@/features/attendance/hooks/use-attendance'
import { buildICalendar, icsFilename, type ICalEvent } from '@/features/calendar/lib/ical'
import { AlternanceCard } from '@/features/alternance/AlternanceCard'
import { SharedReviewsCard } from '@/features/evaluations/components/SharedReviewsCard'
import { useAuthContext } from '@/features/auth/auth-context'
import { DocumentsCard } from '@/features/documents/components/DocumentsCard'
import { DuplicateSessionCard } from '../components/DuplicateSessionCard'
import { SessionWelcomeCard } from '@/features/welcome/SessionWelcomeCard'
import { WaitlistCard } from '../components/WaitlistCard'
import { SessionForm, type SessionFormData } from '../components/SessionForm'
import { SESSION_STATUSES } from '@/lib/constants'
import type { SessionStatus } from '@/lib/types/database'

const STATUS_TRANSITIONS: Record<string, { next: string; label: string }[]> = {
  planifiee: [{ next: 'confirmee', label: 'Confirmer' }],
  confirmee: [{ next: 'en_cours', label: 'Démarrer' }, { next: 'annulee', label: 'Annuler' }],
  en_cours: [{ next: 'terminee', label: 'Terminer' }],
}

const STATUS_COLORS: Record<string, string> = {
  planifiee: 'secondary',
  confirmee: 'default',
  en_cours: 'warning',
  terminee: 'success',
  annulee: 'destructive',
}

export function SessionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: session, isLoading } = useSession(id)
  const { role } = useAuthContext()
  const { data: hasApprentices } = useHasApprentices(id)
  const { data: slots } = useSessionSlots(id)
  const updateSession = useUpdateSession()
  const [editing, setEditing] = useState(false)
  const [duplicating, setDuplicating] = useState(false)

  function handleDownloadICS() {
    if (!session) return
    const formation = session.formations?.title ?? 'Session'
    const trainer = session.trainers
      ? ` — ${session.trainers.first_name ?? ''} ${session.trainers.last_name ?? ''}`.trimEnd()
      : ''
    const location: string = session.is_remote
      ? 'Distanciel'
      : session.locations?.name ?? (typeof session.locations?.address === 'string' ? session.locations.address : '')
    const description = [
      formation,
      session.trainers ? `Formateur : ${session.trainers.first_name} ${session.trainers.last_name}` : null,
      session.code ? `Session ${session.code}` : null,
    ]
      .filter(Boolean)
      .join('\n')

    let events: ICalEvent[]
    if (slots && slots.length > 0) {
      events = slots.map((slot) => {
        const startDay = slot.slot_date
        const startTime = (slot.start_time ?? '09:00').slice(0, 5)
        const endTime = (slot.end_time ?? '17:00').slice(0, 5)
        return {
          uid: `slot-${slot.id}@tadribe`,
          start: `${startDay}T${startTime}:00`,
          end: `${startDay}T${endTime}:00`,
          summary: `${formation}${trainer}${slot.topic ? ` — ${slot.topic}` : ''}`,
          description,
          location,
          url: session.is_remote ? session.remote_url ?? null : null,
          updatedAt: session.updated_at ?? null,
        }
      })
    } else {
      // Fallback: one event spanning the whole session.
      events = [
        {
          uid: `session-${session.id}@tadribe`,
          start: `${session.start_date}T09:00:00`,
          end: `${session.end_date}T17:00:00`,
          summary: `${formation}${trainer}`,
          description,
          location,
          url: session.is_remote ? session.remote_url ?? null : null,
          updatedAt: session.updated_at ?? null,
        },
      ]
    }

    const text = buildICalendar({ calendarName: formation, events })
    const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = icsFilename(session.code ?? formation)
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Fichier .ics téléchargé')
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!session) {
    return <p className="text-center text-muted-foreground py-12">Session non trouvée</p>
  }

  async function handleUpdate(data: SessionFormData) {
    if (!id) return
    try {
      await updateSession.mutateAsync({
        id,
        code: data.code || null,
        start_date: data.start_date,
        end_date: data.end_date,
        trainer_id: data.trainer_id || null,
        location_id: data.location_id || null,
        coordinator_id: data.coordinator_id || null,
        is_remote: data.is_remote ?? false,
        remote_url: data.remote_url || null,
        min_participants: data.min_participants ?? null,
        max_participants: data.max_participants ?? null,
        notes: data.notes || null,
      })
      toast.success('Session mise à jour')
      setEditing(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  async function handleStatusChange(newStatus: string) {
    if (!id) return
    try {
      await updateSession.mutateAsync({ id, status: newStatus as SessionStatus })
      toast.success(`Statut mis à jour : ${SESSION_STATUSES[newStatus as keyof typeof SESSION_STATUSES]}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  const transitions = session.status ? STATUS_TRANSITIONS[session.status] ?? [] : []

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Sessions', href: '/dashboard/sessions' }, { label: session.formations?.title ?? session.code ?? 'Session' }]} />
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <h1 className="text-3xl font-semibold tracking-tight">
            {session.formation_id ? (
              <Link to={`/dashboard/formations/${session.formation_id}`} className="hover:underline">{session.formations?.title ?? 'Session'}</Link>
            ) : (
              session.formations?.title ?? 'Session'
            )}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            {session.code && <Badge variant="outline">{session.code}</Badge>}
            {session.status && (
              <Badge variant={STATUS_COLORS[session.status] as 'default' | 'secondary' | 'success' | 'warning' | 'destructive'}>
                {SESSION_STATUSES[session.status]}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {transitions.map((t) => (
            <Button
              key={t.next}
              size="sm"
              variant={t.next === 'annulee' ? 'destructive' : 'default'}
              onClick={() => handleStatusChange(t.next)}
              disabled={updateSession.isPending}
            >
              {t.label}
            </Button>
          ))}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditing(!editing)}
          >
            {editing ? <X className="mr-2 h-4 w-4" /> : <Pencil className="mr-2 h-4 w-4" />}
            {editing ? 'Annuler' : 'Modifier'}
          </Button>
          <Link to={`/dashboard/sessions/${id}/emargement`}>
            <Button variant="outline" size="sm">
              <ClipboardCheck className="mr-2 h-4 w-4" />
              Émargement
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={handleDownloadICS}>
            <CalendarPlus className="mr-2 h-4 w-4" />
            .ics
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDuplicating(true)} disabled={!slots}>
            <Copy className="mr-2 h-4 w-4" />
            Dupliquer
          </Button>
        </div>
      </div>

      {duplicating && slots && (
        <DuplicateSessionCard session={session} slots={slots} onClose={() => setDuplicating(false)} />
      )}

      {editing && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Modifier la session</CardTitle>
          </CardHeader>
          <CardContent>
            <SessionForm
              session={{ id: session.id, session_slots: slots ?? [] }}
              defaultValues={{
                code: session.code ?? '',
                start_date: session.start_date,
                end_date: session.end_date,
                trainer_id: session.trainer_id ?? '',
                location_id: session.location_id ?? '',
                coordinator_id: session.coordinator_id ?? '',
                is_remote: session.is_remote ?? false,
                remote_url: session.remote_url ?? '',
                min_participants: session.min_participants ?? undefined,
                max_participants: session.max_participants ?? undefined,
                notes: session.notes ?? '',
              }}
              onSubmit={handleUpdate}
              isSubmitting={updateSession.isPending}
              onCancel={() => setEditing(false)}
            />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Dates
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Début</span>
              <span>{new Date(session.start_date).toLocaleDateString('fr-FR')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fin</span>
              <span>{new Date(session.end_date).toLocaleDateString('fr-FR')}</span>
            </div>
            {session.formations?.duration_hours && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Durée</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {session.formations.duration_hours}h
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              {session.is_remote ? <Video className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
              Lieu
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {session.is_remote ? (
              <>
                <p className="font-medium">Formation à distance</p>
                {session.remote_url && (
                  <a
                    href={session.remote_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Lien de connexion
                  </a>
                )}
              </>
            ) : session.locations ? (
              <>
                <p className="font-medium">{session.locations.name}</p>
                {session.locations.capacity && (
                  <p className="text-muted-foreground">Capacité : {session.locations.capacity} places</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">Non défini</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" />
              Formateur
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            {session.trainers ? (
              <div>
                <Link to={`/dashboard/formateurs/${session.trainer_id}`} className="font-medium text-primary hover:underline">
                  {session.trainers.first_name} {session.trainers.last_name}
                </Link>
                {session.trainers.email && (
                  <p className="text-muted-foreground">{session.trainers.email}</p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground">Non assigné</p>
            )}
          </CardContent>
        </Card>
      </div>

      {session.formations?.objectives && session.formations.objectives.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Objectifs de la formation</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc list-inside space-y-1 text-sm">
              {session.formations.objectives.map((obj, i) => (
                <li key={i}>{obj}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            Participants
          </CardTitle>
          <div className="text-sm text-muted-foreground">
            {[
              session.min_participants && `Min : ${session.min_participants}`,
              session.max_participants && `Max : ${session.max_participants}`,
            ].filter(Boolean).join(' / ')}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Link to={`/dashboard/inscriptions?session=${session.id}`}>
              <Button variant="outline" size="sm">
                <ClipboardList className="mr-2 h-4 w-4" />
                Voir les inscriptions
              </Button>
            </Link>
            <Link to={`/dashboard/factures?session=${session.id}`}>
              <Button variant="outline" size="sm">
                <FileText className="mr-2 h-4 w-4" />
                Factures liées
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      <AlternanceCard
        session={session}
        formation={session.formations?.title ?? 'Formation'}
        slotDays={slots?.map((slot) => slot.slot_date)}
        editable={role.isStaff && (session.formations?.category === 'cfa' || !!hasApprentices || !!session.alternance_calendar)}
      />

      <SharedReviewsCard sessionId={session.id} />

      {role.isStaff && (session.status === 'planifiee' || session.status === 'confirmee' || session.status === 'en_cours') && (
        <>
          <SessionWelcomeCard sessionId={session.id} />
          <WaitlistCard session={session} />
        </>
      )}

      <DocumentsCard
        filter={{ session_id: session.id }}
        hint="Visibles aussi par le formateur de la session. Les apprenants ne les voient pas."
      />

      {session.notes && (
        <>
          <Separator />
          <div>
            <h3 className="text-sm font-medium mb-2">Notes</h3>
            <p className="text-sm text-muted-foreground">{session.notes}</p>
          </div>
        </>
      )}
    </div>
  )
}
