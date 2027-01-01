import { Link, useLocation } from 'react-router-dom'
import {
  Accessibility,
  Bell,
  LayoutDashboard,
  Building2,
  Users,
  Target,
  BookOpen,
  CalendarDays,
  CalendarRange,
  MapPin,
  MessageSquareWarning,
  TrendingUp,
  GraduationCap,
  ClipboardList,
  UserCheck,
  Wallet,
  FileText,
  FileSpreadsheet,
  Star,
  Shield,
  Settings,
  Award,
  PenLine,
  Eye,
  ShieldCheck,
  Mail,
  Banknote,
  FolderOpen,
  Handshake,
  UsersRound,
  Lightbulb,
  ChartColumn,
  BadgeCheck,
  Library,
  UserX,
  Repeat,
  ClipboardCheck,
  HeartHandshake,
  Rocket,
  Network,
  CreditCard,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthContext } from '@/features/auth/auth-context'
import { BrandMark } from '@/components/brand/BrandMark'
import { findActiveHref } from './active-nav'

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavSection {
  title?: string
  items: NavItem[]
}

function getNavSections(isStaff: boolean, isFormateur: boolean, isAdmin: boolean): NavSection[] {
  if (isFormateur) {
    return [
      {
        items: [
          { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
        ],
      },
      {
        title: 'Mes formations',
        items: [
          { label: 'Planning', href: '/dashboard/planning', icon: CalendarRange },
          { label: 'Sessions', href: '/dashboard/sessions', icon: CalendarDays },
          { label: 'Apprenants', href: '/dashboard/beneficiaires', icon: GraduationCap },
          { label: 'Apprentissage', href: '/dashboard/apprentissage', icon: Repeat },
          { label: 'Ressources', href: '/dashboard/ressources', icon: Library },
          { label: 'Handicap', href: '/dashboard/handicap', icon: Accessibility },
        ],
      },
    ]
  }

  if (!isStaff) return []

  return [
    {
      items: [
        { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
        { label: 'Statistiques', href: '/dashboard/statistiques', icon: ChartColumn },
      ],
    },
    {
      title: 'Commercial',
      items: [
        { label: 'Entreprises', href: '/dashboard/entreprises', icon: Building2 },
        { label: 'Contacts', href: '/dashboard/contacts', icon: Users },
        { label: 'Pipeline', href: '/dashboard/pipeline', icon: Target },
        { label: 'Devis', href: '/dashboard/devis', icon: FileSpreadsheet },
      ],
    },
    {
      title: 'Formation',
      items: [
        { label: 'Catalogue', href: '/dashboard/formations', icon: BookOpen },
        { label: 'Planning', href: '/dashboard/planning', icon: CalendarRange },
        { label: 'Sessions', href: '/dashboard/sessions', icon: CalendarDays },
        { label: 'Absences', href: '/dashboard/absences', icon: UserX },
        { label: 'Certifications', href: '/dashboard/certifications', icon: BadgeCheck },
        { label: 'Ressources', href: '/dashboard/ressources', icon: Library },
        { label: 'Lieux', href: '/dashboard/lieux', icon: MapPin },
        { label: 'Formateurs', href: '/dashboard/formateurs', icon: UserCheck },
        { label: 'Sous-traitants', href: '/dashboard/sous-traitants', icon: Handshake },
        { label: 'Bénéficiaires', href: '/dashboard/beneficiaires', icon: GraduationCap },
        { label: 'Inscriptions', href: '/dashboard/inscriptions', icon: ClipboardList },
        { label: 'Apprentissage', href: '/dashboard/apprentissage', icon: Repeat },
        { label: 'Examens', href: '/dashboard/examens', icon: ClipboardCheck },
        { label: 'Accompagnement', href: '/dashboard/accompagnement', icon: HeartHandshake },
        { label: 'Handicap', href: '/dashboard/handicap', icon: Accessibility },
        { label: 'Insertion', href: '/dashboard/insertion', icon: Rocket },
        { label: 'Partenaires', href: '/dashboard/partenaires', icon: Network },
      ],
    },
    {
      title: 'Facturation',
      items: [
        { label: 'Factures', href: '/dashboard/factures', icon: FileText },
        { label: 'Paiements', href: '/dashboard/paiements', icon: Banknote },
        { label: 'Financements', href: '/dashboard/financements', icon: Wallet },
        { label: 'Comptabilité', href: '/dashboard/comptabilite', icon: FileSpreadsheet },
        { label: 'Conventions', href: '/dashboard/conventions', icon: PenLine },
        { label: 'Certificats', href: '/dashboard/certificats', icon: Award },
        { label: 'Documents', href: '/dashboard/documents', icon: FolderOpen },
      ],
    },
    {
      title: 'Qualité',
      items: [
        { label: 'Évaluations', href: '/dashboard/evaluations', icon: Star },
        { label: 'Qualiopi', href: '/dashboard/qualiopi', icon: Shield },
        { label: 'Compétences équipe', href: '/dashboard/equipe', icon: Lightbulb },
        { label: 'Réclamations', href: '/dashboard/reclamations', icon: MessageSquareWarning },
        { label: 'Améliorations', href: '/dashboard/ameliorations', icon: TrendingUp },
        { label: 'Revues qualité', href: '/dashboard/revues', icon: UsersRound },
        { label: 'BPF', href: '/dashboard/bpf', icon: FileSpreadsheet },
        { label: 'Veille', href: '/dashboard/veille', icon: Eye },
        { label: 'Audit trail', href: '/dashboard/audit', icon: ShieldCheck },
      ],
    },
    {
      title: 'Paramètres',
      items: [
        { label: 'Paramètres', href: '/dashboard/parametres', icon: Settings },
        { label: 'Mes alertes', href: '/dashboard/alertes', icon: Bell },
        { label: 'Templates email', href: '/dashboard/parametres/emails', icon: Mail },
        ...(isAdmin ? [{ label: 'Abonnement', href: '/dashboard/abonnement', icon: CreditCard }] : []),
      ],
    },
  ]
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const location = useLocation()
  const { organization, role } = useAuthContext()
  const sections = getNavSections(role.isStaff, role.isFormateur, role.isAdmin)
  const activeHref = findActiveHref(
    location.pathname,
    sections.flatMap((section) => section.items.map((item) => item.href)),
  )

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <BrandMark />
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-display font-semibold text-foreground">
            {organization?.name ?? 'Tadribe'}
          </span>
          {organization?.nda && (
            <span className="truncate text-xs text-muted-foreground">NDA {organization.nda}</span>
          )}
        </div>
      </div>

      <nav aria-label="Navigation principale" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-2">
        {sections.map((section, sectionIndex) => (
          <div key={sectionIndex} className="space-y-0.5">
            {section.title && (
              <p className="px-3 pb-1 text-[13px] font-medium text-muted-foreground">{section.title}</p>
            )}
            {section.items.map((item) => {
              const isActive = item.href === activeHref
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    isActive
                      ? 'bg-sidebar-accent font-semibold text-sidebar-accent-foreground shadow-sm'
                      : 'hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
                  )}
                >
                  <item.icon className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="hidden h-screen w-64 shrink-0 border-r lg:block">
      <SidebarContent />
    </aside>
  )
}
