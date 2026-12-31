import { useState } from 'react'
import { Copy, Download, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSessionSlots } from '@/features/attendance/hooks/use-attendance'
import { useAuthContext } from '@/features/auth/auth-context'
import { useUpdateEnrollment, type EnrollmentDetailed } from '@/features/enrollments/hooks/use-enrollments'
import { readOrgSettings } from '@/features/shared/pdf/org-info'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { TablesUpdate } from '@/types/supabase'
import { saveBlob } from './address'
import { reportSending } from './send-toast'
import { useSendWelcome, useWelcomes } from './use-welcome'

/** Documents remis pour une inscription (ind. 9) : envoi du lien personnel, sinon suivi à la main. */
export function WelcomeCard({ enrollment }: { enrollment: EnrollmentDetailed }) {
  const { organization, role } = useAuthContext()
  const { data: welcomes } = useWelcomes(role.isStaff ? [enrollment.id] : [])
  const { data: slots } = useSessionSlots(enrollment.session_id)
  const updateEnrollment = useUpdateEnrollment()
  const send = useSendWelcome()
  const [building, setBuilding] = useState(false)
  const welcome = welcomes?.[0]
  const { beneficiaries: person, sessions: session } = enrollment
  const confirmed = enrollment.status === 'confirme' || enrollment.status === 'en_formation'
  const closed = enrollment.status === 'annule' || enrollment.status === 'abandonne'

  async function update(values: TablesUpdate<'enrollments'>) {
    try {
      await updateEnrollment.mutateAsync({ id: enrollment.id, ...values })
      toast.success('Mis à jour')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Une erreur est survenue')
    }
  }

  async function handleSend() {
    try {
      reportSending(await send.mutateAsync([enrollment.id]))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’envoi a échoué')
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/inscription/${welcome!.token}`)
      toast.success('Lien copié')
    } catch {
      toast.error('Le lien n’a pas pu être copié')
    }
  }

  async function download() {
    if (!organization || !session?.formations || !person) return
    setBuilding(true)
    try {
      const { convocationBlob } = await import('./convocation-pdf')
      const blob = await convocationBlob({
        beneficiary: person,
        organization: { ...organization, legal_mentions: readOrgSettings(organization.settings).legal_mentions ?? null },
        formation: session.formations,
        session,
        location: session.locations,
        trainer: session.trainers,
        slots: slots ?? [],
      })
      saveBlob(blob, `convocation-${person.last_name}.pdf`)
    } catch {
      toast.error('La convocation n’a pas pu être créée')
    } finally {
      setBuilding(false)
    }
  }

  const today = toIsoDay(new Date())
  const rows = [
    // The contract of a person who pays for themselves is handled by WithdrawalCard.
    ...(enrollment.company_id
      ? [
          {
            label: 'Convention signée',
            done: enrollment.convention_signed,
            detail: enrollment.convention_date && formatDay(enrollment.convention_date),
            toggle: (done: boolean) => update({ convention_signed: done, convention_date: done ? today : null }),
          },
        ]
      : []),
    {
      label: 'Convocation envoyée',
      done: enrollment.convocation_sent,
      detail: enrollment.convocation_date && formatDay(enrollment.convocation_date),
      toggle: (done: boolean) => update({ convocation_sent: done, convocation_date: done ? new Date().toISOString() : null }),
    },
    {
      label: 'Livret d’accueil transmis',
      done: enrollment.welcome_booklet_sent,
      detail: null,
      toggle: (done: boolean) => update({ welcome_booklet_sent: done }),
    },
    {
      label: 'Règlement intérieur accepté',
      done: enrollment.rules_acknowledged,
      detail:
        welcome?.rules_accepted_at &&
        `En ligne le ${formatDay(welcome.rules_accepted_at)}, par ${welcome.rules_accepted_name}${welcome.rules_title ? ` (${welcome.rules_title})` : ''}`,
      toggle: (done: boolean) => update({ rules_acknowledged: done }),
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Documents transmis (Ind. 9)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {rows.map(({ label, done, detail, toggle }) => (
          <div key={label} className="flex items-center justify-between gap-4">
            <div>
              <span className="text-sm">{label}</span>
              {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
            </div>
            <Button
              variant={done ? 'default' : 'outline'}
              size="sm"
              onClick={() => toggle(!done)}
              disabled={!role.isStaff || updateEnrollment.isPending || (!!done && !!welcome?.rules_accepted_at && label.startsWith('Règlement'))}
            >
              {done ? 'Fait' : 'À faire'}
            </Button>
          </div>
        ))}
        <div className="space-y-3 border-t pt-4">
          {welcome?.viewed_at && !enrollment.rules_acknowledged && (
            <p className="text-xs text-muted-foreground">
              Dossier ouvert le {formatDay(welcome.viewed_at)}, règlement pas encore accepté
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {role.isStaff && !closed && (
              <Button size="sm" onClick={handleSend} disabled={send.isPending || !confirmed || !person?.email}>
                {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                {enrollment.convocation_sent ? 'Renvoyer le dossier' : 'Envoyer le dossier'}
              </Button>
            )}
            {welcome && !closed && (
              <Button variant="outline" size="sm" onClick={copyLink}>
                <Copy className="mr-2 h-4 w-4" />
                Copier le lien
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={download} disabled={building}>
              {building ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
              Convocation
            </Button>
          </div>
          {role.isStaff && !closed && (!person?.email || !confirmed) && (
            <p className="text-xs text-muted-foreground">
              {person?.email
                ? 'L’envoi est possible quand l’inscription est confirmée.'
                : 'Ajoutez l’adresse email du bénéficiaire pour envoyer le dossier.'}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
