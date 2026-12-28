import { Link } from 'react-router-dom'
import { AuthShell } from '../components/AuthShell'
import { RegisterForm } from '../components/RegisterForm'

export function RegisterPage() {
  return (
    <AuthShell
      title="Créer votre compte"
      description="Vous renseignerez votre organisme de formation juste après."
      footer={
        <>
          Déjà un compte ?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  )
}
