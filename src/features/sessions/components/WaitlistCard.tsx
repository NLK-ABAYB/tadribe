import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { useBeneficiaries } from '@/features/beneficiaries/hooks/use-beneficiaries'
import { useEnrollments } from '@/features/enrollments/hooks/use-enrollments'
import { formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useEnrollFromWaitlist, useJoinWaitlist, useLeaveWaitlist, useWaitlist } from '../hooks/use-waitlist'
import { holdsSeat } from '../lib/seats'

export function WaitlistCard({ session }: { session: Tables<'sessions'> }) {
  const { profile } = useAuthContext()
  const { data: entries, isError } = useWaitlist(session.id)
  const { data: enrollments } = useEnrollments(session.id)
  const { data: beneficiaries } = useBeneficiaries()
  const join = useJoinWaitlist()
  const enroll = useEnrollFromWaitlist()
  const leave = useLeaveWaitlist()
  const [beneficiaryId, setBeneficiaryId] = useState('')

  const active = enrollments?.filter(holdsSeat) ?? []
  const free = session.max_participants && enrollments ? session.max_participants - active.length : null
  const taken = new Set([...active.map((e) => e.beneficiary_id), ...(entries ?? []).map((e) => e.beneficiary_id)])
  const available = beneficiaries?.filter((b) => !taken.has(b.id))
  const busy = join.isPending || enroll.isPending || leave.isPending

  async function run(action: Promise<unknown>, success: string, failure: string) {
    try {
      await action
      toast.success(success)
      return true
    } catch {
      toast.error(failure)
      return false
    }
  }

  async function handleJoin() {
    if (!profile?.organization_id) return
    const entry = {
      organization_id: profile.organization_id,
      session_id: session.id,
      beneficiary_id: beneficiaryId,
      created_by: profile.id,
    }
    if (await run(join.mutateAsync(entry), 'Ajouté à la liste d’attente', 'L’ajout a échoué')) setBeneficiaryId('')
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Liste d’attente</CardTitle>
        {free !== null && (
          <p className="text-sm text-muted-foreground">
            {free > 0 ? `${free} place${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''}` : 'Session complète'}, {active.length}{' '}
            inscrit{active.length > 1 ? 's' : ''} sur {session.max_participants}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isError ? (
          <p className="text-sm text-destructive">Impossible de charger la liste d’attente.</p>
        ) : !entries?.length ? (
          <p className="text-sm text-muted-foreground">Personne n’est en attente.</p>
        ) : (
          <ol className="divide-y text-sm">
            {entries.map((entry, index) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <Link to={`/dashboard/beneficiaires/${entry.beneficiary_id}`} className="font-medium text-primary hover:underline">
                    {index + 1}. {entry.beneficiaries.first_name} {entry.beneficiaries.last_name}
                  </Link>
                  <p className="text-muted-foreground">
                    Depuis le {formatDay(entry.created_at)}
                    {(entry.beneficiaries.phone || entry.beneficiaries.email) &&
                      `, ${entry.beneficiaries.phone || entry.beneficiaries.email}`}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={free !== null && free <= 0 ? 'outline' : 'default'}
                    disabled={busy}
                    onClick={() => {
                      if (free !== null && free <= 0 && !confirm('La session est complète. Inscrire quand même cette personne ?')) return
                      void run(enroll.mutateAsync(entry.id), 'Inscription créée', 'L’inscription a échoué')
                    }}
                  >
                    Inscrire
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => run(leave.mutateAsync(entry.id), 'Retiré de la liste', 'Le retrait a échoué')}
                  >
                    Retirer
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        {!!available?.length && enrollments && entries && (
          <div className="space-y-2">
            <Label htmlFor="waitlist-beneficiary">Ajouter un bénéficiaire</Label>
            <div className="flex max-w-lg gap-2">
              <Select id="waitlist-beneficiary" value={beneficiaryId} onChange={(e) => setBeneficiaryId(e.target.value)}>
                <option value="">Choisir…</option>
                {available.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.last_name} {b.first_name}{b.companies ? ` (${b.companies.name})` : ''}
                  </option>
                ))}
              </Select>
              <Button variant="outline" disabled={!beneficiaryId || busy} onClick={handleJoin}>Ajouter</Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
