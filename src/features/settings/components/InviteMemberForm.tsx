import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useInviteUser } from '@/features/shared/hooks/use-invite-user'
import { useTrainers } from '@/features/trainers/hooks/use-trainers'
import { USER_ROLES } from '@/lib/constants'

interface InviteFormData {
  role: 'gestionnaire' | 'commercial' | 'formateur'
  trainer_id: string
  first_name: string
  last_name: string
  email: string
}

export function InviteMemberForm({ onDone }: { onDone: () => void }) {
  const inviteUser = useInviteUser()
  const { data: trainers } = useTrainers()
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<InviteFormData>({
    defaultValues: { role: 'gestionnaire', trainer_id: '', first_name: '', last_name: '', email: '' },
  })
  const isTrainer = watch('role') === 'formateur'

  function handleTrainer(id: string) {
    const trainer = trainers?.find((t) => t.id === id)
    if (!trainer) return
    setValue('first_name', trainer.first_name)
    setValue('last_name', trainer.last_name)
    setValue('email', trainer.email ?? '')
  }

  const submit = handleSubmit(async (data) => {
    try {
      const result = await inviteUser.mutateAsync({
        role: data.role,
        email: data.email.trim(),
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        target_id: isTrainer ? data.trainer_id : undefined,
      })
      toast.success(
        result.already_invited ? 'Ce compte existait déjà : il a rejoint votre organisme' : 'Invitation envoyée',
      )
      onDone()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’invitation n’a pas pu être envoyée')
    }
  })

  return (
    <form onSubmit={submit} className="mb-4 space-y-4 rounded-lg border bg-muted/30 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="invite-role">Rôle</Label>
          <Select id="invite-role" {...register('role')}>
            {(['gestionnaire', 'commercial', 'formateur'] as const).map((role) => (
              <option key={role} value={role}>
                {USER_ROLES[role]}
              </option>
            ))}
          </Select>
        </div>
        {isTrainer && (
          <div className="space-y-2">
            <Label htmlFor="invite-trainer">Fiche formateur *</Label>
            <Select
              id="invite-trainer"
              {...register('trainer_id', {
                validate: (value, form) => form.role !== 'formateur' || value !== '' || 'Choisissez une fiche',
                onChange: (event) => handleTrainer(event.target.value),
              })}
            >
              <option value="">Choisir</option>
              {trainers
                ?.filter((trainer) => !trainer.profile_id)
                .map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.first_name} {trainer.last_name}
                  </option>
                ))}
            </Select>
            {errors.trainer_id && <p className="text-sm text-destructive">{errors.trainer_id.message}</p>}
          </div>
        )}
        <div className="space-y-2 sm:col-start-1">
          <Label htmlFor="invite-first-name">Prénom *</Label>
          <Input id="invite-first-name" {...register('first_name', { validate: (v) => !!v.trim() || 'Prénom requis' })} />
          {errors.first_name && <p className="text-sm text-destructive">{errors.first_name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-last-name">Nom *</Label>
          <Input id="invite-last-name" {...register('last_name', { validate: (v) => !!v.trim() || 'Nom requis' })} />
          {errors.last_name && <p className="text-sm text-destructive">{errors.last_name.message}</p>}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="invite-email">Email *</Label>
          <Input id="invite-email" type="email" {...register('email', { required: 'Email requis' })} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={inviteUser.isPending}>
          {inviteUser.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Envoyer l’invitation
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onDone}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
