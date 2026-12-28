import { Link, useNavigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuthContext } from '../auth-context'
import { AuthShell } from '../components/AuthShell'
import { PasswordForm } from '../components/PasswordForm'

/** Target of the reset email: Supabase opens a session from the link before this renders. */
export function ResetPasswordPage() {
  const { user, loading } = useAuthContext()
  const navigate = useNavigate()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) {
    return (
      <AuthShell title="Lien expiré" description="Ce lien n’est plus valable ou a déjà été utilisé.">
        <Button asChild className="w-full">
          <Link to="/forgot-password">Recevoir un nouveau lien</Link>
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Nouveau mot de passe" description={`Pour le compte ${user.email}`}>
      <PasswordForm onSuccess={() => navigate('/dashboard', { replace: true })} />
    </AuthShell>
  )
}
