import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { PUBLISHER } from './publisher'

const LINKS = [
  { to: '/mentions-legales', label: 'Mentions légales' },
  { to: '/conditions-de-vente', label: 'Conditions de vente' },
  { to: '/confidentialite', label: 'Confidentialité' },
  { to: '/sous-traitance', label: 'Traitement des données' },
]

export function LegalLinks({ className }: { className?: string }) {
  if (!PUBLISHER) return null
  return (
    <nav aria-label="Informations légales" className={cn('flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground', className)}>
      {LINKS.map(({ to, label }) => (
        <Link key={to} to={to} className="hover:text-foreground">
          {label}
        </Link>
      ))}
    </nav>
  )
}
