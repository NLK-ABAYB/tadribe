import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { toLines } from '@/lib/lines'
import type { Tables } from '@/types/supabase'
import { useCreateInterview, useInterviews } from '../hooks/use-team'
import { MemberSelect } from './MemberSelect'

export function InterviewsCard({ members, canEdit }: { members: Tables<'profiles'>[]; canEdit: boolean }) {
  const { profile } = useAuthContext()
  const { data: interviews, isLoading, isError } = useInterviews()
  const createInterview = useCreateInterview()
  const [adding, setAdding] = useState(false)

  const nameOf = (id: string) => {
    const member = members.find((m) => m.id === id)
    return member ? `${member.first_name} ${member.last_name}` : 'Ancien membre'
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile?.organization_id) return
    const values = new FormData(event.currentTarget)
    try {
      await createInterview.mutateAsync({
        organization_id: profile.organization_id,
        interviewer_id: profile.id,
        profile_id: String(values.get('profile_id')),
        interview_date: String(values.get('interview_date')),
        next_interview: String(values.get('next_interview')) || null,
        summary: String(values.get('summary')).trim() || null,
        training_needs: toLines(String(values.get('training_needs'))),
      })
      toast.success('Entretien enregistré')
      setAdding(false)
    } catch {
      toast.error('L’entretien n’a pas été enregistré')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">Entretiens professionnels</CardTitle>
        {canEdit && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Lisibles par l’administrateur et la personne concernée uniquement.</p>
        {adding && (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <MemberSelect id="interview-member" members={members} />
              <div className="space-y-2">
                <Label htmlFor="interview-date">Date *</Label>
                <Input id="interview-date" name="interview_date" type="date" required defaultValue={toIsoDay(new Date())} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="interview-next">Prochain entretien</Label>
                <Input id="interview-next" name="next_interview" type="date" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="interview-summary">Synthèse</Label>
                <Textarea id="interview-summary" name="summary" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="interview-needs">Besoins de formation (un par ligne)</Label>
                <Textarea id="interview-needs" name="training_needs" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={createInterview.isPending}>
                {createInterview.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            </div>
          </form>
        )}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les entretiens.</p>
        ) : !interviews?.length ? (
          <p className="text-sm text-muted-foreground">Aucun entretien enregistré.</p>
        ) : (
          <ul className="divide-y text-sm">
            {interviews.map((interview) => (
              <li key={interview.id} className="space-y-1 py-3">
                <div className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-medium">{nameOf(interview.profile_id)}</span>
                  <span className="text-muted-foreground">{formatDay(interview.interview_date)}</span>
                </div>
                {interview.summary && <p className="whitespace-pre-wrap text-muted-foreground">{interview.summary}</p>}
                {!!interview.training_needs?.length && <p>Besoins : {interview.training_needs.join(', ')}</p>}
                {interview.next_interview && (
                  <p className="text-muted-foreground">Prochain entretien le {formatDay(interview.next_interview)}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
