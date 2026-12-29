import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { sendMagicLink, signInWithEmail } from '@/lib/hooks/use-auth'

const loginSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
})

type LoginFormData = z.infer<typeof loginSchema>

export function LoginForm() {
  const [error, setError] = useState<string | null>(null)
  const [linkSentTo, setLinkSentTo] = useState<string | null>(null)
  const [sendingLink, setSendingLink] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const {
    register,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  async function handleMagicLink() {
    setError(null)
    if (!(await trigger('email', { shouldFocus: true }))) return
    const email = getValues('email')
    setSendingLink(true)
    try {
      await sendMagicLink(email)
      setLinkSentTo(email)
    } catch {
      setError('Le lien n’a pas pu être envoyé. Réessayez dans une minute.')
    } finally {
      setSendingLink(false)
    }
  }

  async function onSubmit(data: LoginFormData) {
    setError(null)
    try {
      await signInWithEmail(data.email, data.password)
      // Send the user to where they were trying to go (or `/dashboard`);
      // RequireAuth and AppLayout will then route them to /onboarding if
      // they have no organization yet.
      const from = (location.state as { from?: { pathname: string } } | null)
        ?.from?.pathname
      const target = from && from !== '/login' ? from : '/dashboard'
      console.log('[LoginForm] sign-in success → navigate to', target)
      navigate(target, { replace: true })
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message === 'Invalid login credentials'
            ? 'Email ou mot de passe incorrect'
            : err.message
          : 'Une erreur est survenue'
      )
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="vous@exemple.fr"
          {...register('email')}
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Mot de passe</Label>
          <Link
            to="/forgot-password"
            className="text-sm text-primary hover:underline"
          >
            Mot de passe oubli&eacute; ?
          </Link>
        </div>
        <Input
          id="password"
          type="password"
          placeholder="••••••••"
          {...register('password')}
        />
        {errors.password && (
          <p className="text-sm text-destructive">{errors.password.message}</p>
        )}
      </div>

      {error && (
        <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Se connecter
      </Button>
      <Button type="button" variant="outline" className="w-full" onClick={handleMagicLink} disabled={sendingLink}>
        {sendingLink && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Recevoir un lien de connexion par email
      </Button>
      {linkSentTo && (
        <p role="status" className="text-sm text-muted-foreground">
          Si un compte existe pour {linkSentTo}, un lien de connexion vient de lui être envoyé.
        </p>
      )}
    </form>
  )
}
