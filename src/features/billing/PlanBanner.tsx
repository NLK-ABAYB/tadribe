import { Link } from 'react-router-dom'
import { useAuthContext } from '@/features/auth/auth-context'
import { readAccess } from './access'
import { useSubscription } from './use-billing'

/** Shown when there is something to do: trial ending within a week, payment refused, or access over. */
export function PlanBanner() {
  const { profile, role } = useAuthContext()
  const { data } = useSubscription(role.isStaff ? profile?.organization_id : null)
  if (!data) return null

  const access = readAccess(data)
  let message: string
  if (access.kind === 'termine') {
    message = 'Votre accès complet est terminé. Vous pouvez lire, exporter et finir les formations en cours, mais plus en créer.'
  } else if (access.kind === 'impaye') {
    message = 'Votre dernier paiement a été refusé. Vérifiez votre moyen de paiement pour garder votre accès.'
  } else if (access.kind === 'essai' && access.daysLeft <= 7) {
    message = access.daysLeft === 1 ? 'Votre essai gratuit se termine dans moins de 24 heures.' : `Votre essai gratuit se termine dans ${access.daysLeft} jours.`
  } else return null

  return (
    <p role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 bg-apricot-soft px-4 py-2.5 text-sm text-apricot-ink sm:px-6 lg:px-8">
      {message}
      {role.isAdmin ? (
        <Link to="/dashboard/abonnement" className="font-semibold underline">
          {access.kind === 'impaye' ? 'Mettre à jour' : 'Choisir une offre'}
        </Link>
      ) : (
        <span>Prévenez l’administrateur de votre organisme.</span>
      )}
    </p>
  )
}
