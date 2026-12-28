import { Link } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { LoginForm } from '../components/LoginForm'

export function LoginPage() {
  return (
    <AuthShell
      title="Bon retour"
      description="Connectez-vous à votre espace de gestion."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Créer un organisme
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  )
}
