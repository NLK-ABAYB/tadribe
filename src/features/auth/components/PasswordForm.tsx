import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { updatePassword } from '@/lib/hooks/use-auth'

const schema = z
  .object({
    password: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères'),
    confirmation: z.string(),
  })
  .refine((data) => data.password === data.confirmation, {
    path: ['confirmation'],
    message: 'Les deux mots de passe sont différents',
  })

type PasswordFormData = z.infer<typeof schema>

export function PasswordForm({ onSuccess }: { onSuccess?: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: PasswordFormData) {
    try {
      await updatePassword(data.password)
      toast.success('Mot de passe enregistré')
      reset()
      onSuccess?.()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le mot de passe n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="new-password">Nouveau mot de passe</Label>
        <Input id="new-password" type="password" autoComplete="new-password" {...register('password')} />
        {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirmation</Label>
        <Input id="confirm-password" type="password" autoComplete="new-password" {...register('confirmation')} />
        {errors.confirmation && <p className="text-sm text-destructive">{errors.confirmation.message}</p>}
      </div>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Enregistrer le mot de passe
      </Button>
    </form>
  )
}
