import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { CalendarClock, Loader2, Mail, Phone, Plus, StickyNote } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { INTERACTION_TYPES } from '@/lib/constants'
import { useAuthContext } from '@/features/auth/auth-context'
import type { Tables } from '@/types/supabase'
import { useCreateInteraction, useInteractions } from '../hooks/use-interactions'

type InteractionType = keyof typeof INTERACTION_TYPES

const ICONS = { appel: Phone, email: Mail, rdv: CalendarClock, note: StickyNote }

interface InteractionFormData {
  interaction_type: InteractionType
  interaction_date: string
  contact_id: string
  subject: string
  content: string
}

function nowForInput(): string {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

export function InteractionsCard({ companyId, contacts }: { companyId: string; contacts: Tables<'contacts'>[] }) {
  const [showForm, setShowForm] = useState(false)
  const { data: interactions, isLoading, isError } = useInteractions(companyId)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Historique des échanges</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setShowForm(!showForm)}>
          <Plus className="mr-1 h-3 w-3" />
          Noter un échange
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <InteractionForm companyId={companyId} contacts={contacts} onDone={() => setShowForm(false)} />
        )}
        {isLoading ? (
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les échanges.</p>
        ) : !interactions?.length ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Aucun échange noté. Appels, emails et rendez-vous s’afficheront ici.
          </p>
        ) : (
          <ul className="divide-y">
            {interactions.map((interaction) => {
              const type = interaction.interaction_type as InteractionType
              const Icon = ICONS[type] ?? StickyNote
              const people = [interaction.contacts, interaction.profiles]
                .filter((p) => p !== null)
                .map((p) => `${p.first_name} ${p.last_name}`)
              return (
                <li key={interaction.id} className="flex gap-3 py-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
                  <div className="min-w-0 space-y-1 text-sm">
                    <p className="font-medium">
                      {interaction.subject || INTERACTION_TYPES[type] || interaction.interaction_type}
                    </p>
                    {interaction.content && (
                      <p className="whitespace-pre-wrap text-muted-foreground">{interaction.content}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {[
                        interaction.interaction_date &&
                          new Date(interaction.interaction_date).toLocaleString('fr-FR', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }),
                        ...people,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

interface InteractionFormProps {
  companyId: string
  contacts: Tables<'contacts'>[]
  onDone: () => void
}

function InteractionForm({ companyId, contacts, onDone }: InteractionFormProps) {
  const { profile } = useAuthContext()
  const createInteraction = useCreateInteraction()
  const { register, handleSubmit, formState } = useForm<InteractionFormData>({
    defaultValues: {
      interaction_type: 'appel',
      interaction_date: nowForInput(),
      contact_id: '',
      subject: '',
      content: '',
    },
  })

  async function onSubmit(data: InteractionFormData) {
    if (!profile?.organization_id) return
    try {
      await createInteraction.mutateAsync({
        organization_id: profile.organization_id,
        company_id: companyId,
        contact_id: data.contact_id || null,
        interaction_type: data.interaction_type,
        interaction_date: new Date(data.interaction_date).toISOString(),
        subject: data.subject.trim(),
        content: data.content.trim() || null,
        performed_by: profile.id,
      })
      toast.success('Échange enregistré')
      onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’échange n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 border-b pb-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="interaction_type">Type</Label>
          <Select id="interaction_type" {...register('interaction_type')}>
            {Object.entries(INTERACTION_TYPES).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="interaction_date">Date</Label>
          <Input
            id="interaction_date"
            type="datetime-local"
            {...register('interaction_date', { required: true })}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="interaction_contact">Contact</Label>
          <Select id="interaction_contact" {...register('contact_id')}>
            <option value="">Non précisé</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
            ))}
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="interaction_subject">Objet *</Label>
        <Input
          id="interaction_subject"
          {...register('subject', { validate: (v) => v.trim() !== '' || 'Objet requis' })}
        />
        {formState.errors.subject && (
          <p className="text-sm text-destructive">{formState.errors.subject.message}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="interaction_content">Compte rendu</Label>
        <Textarea id="interaction_content" {...register('content')} />
      </div>
      <Button type="submit" size="sm" disabled={createInteraction.isPending}>
        Enregistrer
      </Button>
    </form>
  )
}
