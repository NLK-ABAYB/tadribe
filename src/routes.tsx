import { lazy, Suspense } from 'react'
import { createBrowserRouter } from 'react-router-dom'
import {
  LayoutDashboard, BookOpen, FileText, Award, CheckCircle2,
  Users, Repeat, Wallet, GraduationCap, Loader2, FolderOpen,
} from 'lucide-react'
import { AppLayout } from '@/components/layout/AppLayout'
import { PortalLayout } from '@/components/layout/PortalLayout'
import { RequireAuth } from '@/features/auth/components/RequireAuth'

// Lazy loader helper for named exports
function lazyNamed<T extends string>(
  loader: () => Promise<Record<T, React.ComponentType>>,
  name: T,
) {
  return lazy(() =>
    loader().then((mod) => ({ default: mod[name] })),
  )
}

// Landing page (public, smart redirect)
const LandingOrDashboard = lazyNamed(() => import('@/features/landing/components/LandingOrDashboard'), 'LandingOrDashboard')

// Auth pages (public)
const LoginPage = lazyNamed(() => import('@/features/auth/pages/LoginPage'), 'LoginPage')
const DiscoverPage = lazyNamed(() => import('@/features/landing/pages/DiscoverPage'), 'DiscoverPage')
const RegisterPage = lazyNamed(() => import('@/features/auth/pages/RegisterPage'), 'RegisterPage')
const ForgotPasswordPage = lazyNamed(() => import('@/features/auth/pages/ForgotPasswordPage'), 'ForgotPasswordPage')
const ResetPasswordPage = lazyNamed(() => import('@/features/auth/pages/ResetPasswordPage'), 'ResetPasswordPage')
const ProfilePage = lazyNamed(() => import('@/features/settings/pages/ProfilePage'), 'ProfilePage')

// Onboarding (authenticated user without an organization yet)
const OnboardingPage = lazyNamed(() => import('@/features/onboarding/pages/OnboardingPage'), 'OnboardingPage')

// Dashboard
const DashboardPage = lazyNamed(() => import('@/features/dashboard/pages/DashboardPage'), 'DashboardPage')

// Commercial
const CompaniesListPage = lazyNamed(() => import('@/features/commercial/pages/CompaniesListPage'), 'CompaniesListPage')
const CompanyDetailPage = lazyNamed(() => import('@/features/commercial/pages/CompanyDetailPage'), 'CompanyDetailPage')
const ContactsListPage = lazyNamed(() => import('@/features/commercial/pages/ContactsListPage'), 'ContactsListPage')
const PipelinePage = lazyNamed(() => import('@/features/commercial/pages/PipelinePage'), 'PipelinePage')

// Sessions
const SessionsListPage = lazyNamed(() => import('@/features/sessions/pages/SessionsListPage'), 'SessionsListPage')
const LocationsPage = lazyNamed(() => import('@/features/sessions/pages/LocationsPage'), 'LocationsPage')
const PlanningPage = lazyNamed(() => import('@/features/calendar/pages/PlanningPage'), 'PlanningPage')
const SessionDetailPage = lazyNamed(() => import('@/features/sessions/pages/SessionDetailPage'), 'SessionDetailPage')

// Invoicing
const InvoicesListPage = lazyNamed(() => import('@/features/invoicing/pages/InvoicesListPage'), 'InvoicesListPage')
const InvoiceDetailPage = lazyNamed(() => import('@/features/invoicing/pages/InvoiceDetailPage'), 'InvoiceDetailPage')
const PaymentsPage = lazyNamed(() => import('@/features/invoicing/pages/PaymentsPage'), 'PaymentsPage')
const InvoiceEditPage = lazyNamed(() => import('@/features/invoicing/pages/InvoiceEditPage'), 'InvoiceEditPage')

// Catalogue (Formations)
const FormationsListPage = lazyNamed(() => import('@/features/catalogue/pages/FormationsListPage'), 'FormationsListPage')
const FormationDetailPage = lazyNamed(() => import('@/features/catalogue/pages/FormationDetailPage'), 'FormationDetailPage')

// Formateurs
const TrainersListPage = lazyNamed(() => import('@/features/trainers/pages/TrainersListPage'), 'TrainersListPage')
const TrainerDetailPage = lazyNamed(() => import('@/features/trainers/pages/TrainerDetailPage'), 'TrainerDetailPage')

// Bénéficiaires
const BeneficiariesListPage = lazyNamed(() => import('@/features/beneficiaries/pages/BeneficiariesListPage'), 'BeneficiariesListPage')
const BeneficiaryDetailPage = lazyNamed(() => import('@/features/beneficiaries/pages/BeneficiaryDetailPage'), 'BeneficiaryDetailPage')

// Inscriptions
const EnrollmentsListPage = lazyNamed(() => import('@/features/enrollments/pages/EnrollmentsListPage'), 'EnrollmentsListPage')
const EnrollmentDetailPage = lazyNamed(() => import('@/features/enrollments/pages/EnrollmentDetailPage'), 'EnrollmentDetailPage')

// Émargement
const AttendancePage = lazyNamed(() => import('@/features/attendance/pages/AttendancePage'), 'AttendancePage')

// Documents
const DocumentsPage = lazyNamed(() => import('@/features/documents/pages/DocumentsPage'), 'DocumentsPage')
const CertificatesPage = lazyNamed(() => import('@/features/documents/pages/CertificatesPage'), 'CertificatesPage')

// Conventions (dedicated feature)
const ConventionsListPage = lazyNamed(() => import('@/features/conventions/pages/ConventionsListPage'), 'ConventionsListPage')
const ConventionDetailPage = lazyNamed(() => import('@/features/conventions/pages/ConventionDetailPage'), 'ConventionDetailPage')

// Quotes (devis)
const QuotesListPage = lazyNamed(() => import('@/features/quotes/pages/QuotesListPage'), 'QuotesListPage')
const QuoteDetailPage = lazyNamed(() => import('@/features/quotes/pages/QuoteDetailPage'), 'QuoteDetailPage')
const QuoteEditPage = lazyNamed(() => import('@/features/quotes/pages/QuoteEditPage'), 'QuoteEditPage')

// Financements
const FundingListPage = lazyNamed(() => import('@/features/funding/pages/FundingListPage'), 'FundingListPage')
const FundingDetailPage = lazyNamed(() => import('@/features/funding/pages/FundingDetailPage'), 'FundingDetailPage')

// Évaluations
const EvaluationsListPage = lazyNamed(() => import('@/features/evaluations/pages/EvaluationsListPage'), 'EvaluationsListPage')
const EvaluationDetailPage = lazyNamed(() => import('@/features/evaluations/pages/EvaluationDetailPage'), 'EvaluationDetailPage')

const PublicSurveyPage = lazyNamed(() => import('@/features/evaluations/pages/PublicSurveyPage'), 'PublicSurveyPage')

// Qualité
const ComplaintsPage = lazyNamed(() => import('@/features/quality/pages/ComplaintsPage'), 'ComplaintsPage')
const ComplaintDetailPage = lazyNamed(() => import('@/features/quality/pages/ComplaintDetailPage'), 'ComplaintDetailPage')
const ApprenticeshipPage = lazyNamed(() => import('@/features/apprenticeship/pages/ApprenticeshipPage'), 'ApprenticeshipPage')
const ExamsPage = lazyNamed(() => import('@/features/exams/ExamsPage'), 'ExamsPage')
const SupportPage = lazyNamed(() => import('@/features/support/SupportPage'), 'SupportPage')
const WelcomeSettingsPage = lazyNamed(() => import('@/features/welcome/WelcomeSettingsPage'), 'WelcomeSettingsPage')
const PublicWelcomePage = lazyNamed(() => import('@/features/welcome/PublicWelcomePage'), 'PublicWelcomePage')
const DisabilityPage = lazyNamed(() => import('@/features/disability/DisabilityPage'), 'DisabilityPage')
const PartnersPage = lazyNamed(() => import('@/features/partners/PartnersPage'), 'PartnersPage')
const InsertionPage = lazyNamed(() => import('@/features/insertion/InsertionPage'), 'InsertionPage')
const AbsencesPage = lazyNamed(() => import('@/features/attendance/pages/AbsencesPage'), 'AbsencesPage')
const CertificationsPage = lazyNamed(() => import('@/features/catalogue/pages/CertificationsPage'), 'CertificationsPage')
const ResourcesPage = lazyNamed(() => import('@/features/resources/pages/ResourcesPage'), 'ResourcesPage')
const StatisticsPage = lazyNamed(() => import('@/features/statistics/pages/StatisticsPage'), 'StatisticsPage')
const TeamPage = lazyNamed(() => import('@/features/team/pages/TeamPage'), 'TeamPage')
const QualityReviewsPage = lazyNamed(() => import('@/features/quality/pages/QualityReviewsPage'), 'QualityReviewsPage')
const SubcontractorsPage = lazyNamed(() => import('@/features/subcontractors/pages/SubcontractorsPage'), 'SubcontractorsPage')
const SubcontractorDetailPage = lazyNamed(() => import('@/features/subcontractors/pages/SubcontractorDetailPage'), 'SubcontractorDetailPage')
const ImprovementActionsPage = lazyNamed(() => import('@/features/quality/pages/ImprovementActionsPage'), 'ImprovementActionsPage')
const QualiopiDashboardPage = lazyNamed(() => import('@/features/quality/pages/QualiopiDashboardPage'), 'QualiopiDashboardPage')
const VeilleReglementairePage = lazyNamed(() => import('@/features/quality/pages/VeilleReglementairePage'), 'VeilleReglementairePage')

// Audit trail + vérification de sceaux
const AuditLogPage = lazyNamed(() => import('@/features/audit/pages/AuditLogPage'), 'AuditLogPage')
const VerifySealPage = lazyNamed(() => import('@/features/audit/pages/VerifySealPage'), 'VerifySealPage')

// Public émargement QR (hors auth)
const SignSlotPage = lazyNamed(() => import('@/features/attendance/pages/SignSlotPage'), 'SignSlotPage')

// BPF
const BPFListPage = lazyNamed(() => import('@/features/bpf/pages/BPFListPage'), 'BPFListPage')
const BPFDetailPage = lazyNamed(() => import('@/features/bpf/pages/BPFDetailPage'), 'BPFDetailPage')

// Email templates
const AlertSettingsPage = lazyNamed(() => import('@/features/alerts/AlertSettingsPage'), 'AlertSettingsPage')
const EmailTemplatesPage = lazyNamed(() => import('@/features/email/pages/EmailTemplatesPage'), 'EmailTemplatesPage')

// Comptabilité (FEC)
const AccountingPage = lazyNamed(() => import('@/features/accounting/pages/AccountingPage'), 'AccountingPage')

// Paramètres
const BillingPage = lazyNamed(() => import('@/features/billing/BillingPage'), 'BillingPage')
const SettingsPage = lazyNamed(() => import('@/features/settings/pages/SettingsPage'), 'SettingsPage')

// 404
const LegalNoticePage = lazyNamed(() => import('@/features/legal/LegalPages'), 'LegalNoticePage')
const PrivacyPage = lazyNamed(() => import('@/features/legal/LegalPages'), 'PrivacyPage')
const SalesTermsPage = lazyNamed(() => import('@/features/legal/SalesTermsPage'), 'SalesTermsPage')
const DataProcessingPage = lazyNamed(() => import('@/features/legal/LegalPages'), 'DataProcessingPage')
const NotFoundPage = lazyNamed(() => import('@/components/shared/NotFoundPage'), 'NotFoundPage')

// Portail Apprenant
const LearnerDashboardPage = lazyNamed(() => import('@/features/portal-learner/pages/LearnerDashboardPage'), 'LearnerDashboardPage')
const LearnerFormationDetailPage = lazyNamed(() => import('@/features/portal-learner/pages/LearnerFormationDetailPage'), 'LearnerFormationDetailPage')
const LearnerDocumentsPage = lazyNamed(() => import('@/features/portal-learner/pages/LearnerDocumentsPage'), 'LearnerDocumentsPage')
const LearnerCertificatesPage = lazyNamed(() => import('@/features/portal-learner/pages/LearnerCertificatesPage'), 'LearnerCertificatesPage')
const LearnerEvaluationsPage = lazyNamed(() => import('@/features/portal-learner/pages/LearnerEvaluationsPage'), 'LearnerEvaluationsPage')

// Portail Entreprise
const CompanyDashboardPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyDashboardPage'), 'CompanyDashboardPage')
const CompanyApprenticesPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyApprenticesPage'), 'CompanyApprenticesPage')
const CompanyCollaboratorsPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyCollaboratorsPage'), 'CompanyCollaboratorsPage')
const CompanyFormationsPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyFormationsPage'), 'CompanyFormationsPage')
const CompanyInvoicesPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyInvoicesPage'), 'CompanyInvoicesPage')
const CompanyDocumentsPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyDocumentsPage'), 'CompanyDocumentsPage')
const CompanyFundingPage = lazyNamed(() => import('@/features/portal-company/pages/CompanyFundingPage'), 'CompanyFundingPage')

function PublicFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
    </div>
  )
}

function publicElement(Component: React.ComponentType) {
  return (
    <Suspense fallback={<PublicFallback />}>
      <Component />
    </Suspense>
  )
}

export const router = createBrowserRouter([
  // Public: landing page (redirects to /dashboard if authenticated)
  { path: '/', element: publicElement(LandingOrDashboard) },

  // Public routes
  { path: '/login', element: publicElement(LoginPage) },
  { path: '/decouvrir', element: publicElement(DiscoverPage) },
  { path: '/register', element: publicElement(RegisterPage) },
  { path: '/forgot-password', element: publicElement(ForgotPasswordPage) },
  { path: '/reset-password', element: publicElement(ResetPasswordPage) },

  { path: '/mentions-legales', element: publicElement(LegalNoticePage) },
  { path: '/confidentialite', element: publicElement(PrivacyPage) },
  { path: '/conditions-de-vente', element: publicElement(SalesTermsPage) },
  { path: '/sous-traitance', element: publicElement(DataProcessingPage) },

  // Public verifier for document seals (no auth required — designed for auditors)
  { path: '/verifier/:token', element: publicElement(VerifySealPage) },
  { path: '/emargement/:token', element: publicElement(SignSlotPage) },
  { path: '/inscription/:token', element: publicElement(PublicWelcomePage) },
  { path: '/satisfaction/:token', element: publicElement(PublicSurveyPage) },

  // Onboarding (authenticated, but profile.organization_id IS NULL)
  {
    path: '/onboarding',
    element: (
      <RequireAuth>
        <Suspense fallback={<PublicFallback />}>
          <OnboardingPage />
        </Suspense>
      </RequireAuth>
    ),
  },

  // Protected routes (staff workspace)
  {
    path: '/dashboard',
    element: (
      <RequireAuth>
        <AppLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <DashboardPage /> },

      // Commercial
      { path: 'entreprises', element: <CompaniesListPage /> },
      { path: 'entreprises/:id', element: <CompanyDetailPage /> },
      { path: 'contacts', element: <ContactsListPage /> },
      { path: 'pipeline', element: <PipelinePage /> },

      // Sessions
      { path: 'planning', element: <PlanningPage /> },
      { path: 'lieux', element: <LocationsPage /> },
      { path: 'sessions', element: <SessionsListPage /> },
      { path: 'sessions/:id', element: <SessionDetailPage /> },

      // Invoicing
      { path: 'factures', element: <InvoicesListPage /> },
      { path: 'factures/new', element: <InvoiceEditPage /> },
      { path: 'factures/:id', element: <InvoiceDetailPage /> },

      // Catalogue (Formations)
      { path: 'formations', element: <FormationsListPage /> },
      { path: 'formations/:id', element: <FormationDetailPage /> },

      // Formateurs
      { path: 'formateurs', element: <TrainersListPage /> },
      { path: 'formateurs/:id', element: <TrainerDetailPage /> },

      // Bénéficiaires
      { path: 'beneficiaires', element: <BeneficiariesListPage /> },
      { path: 'beneficiaires/:id', element: <BeneficiaryDetailPage /> },

      // Inscriptions
      { path: 'inscriptions', element: <EnrollmentsListPage /> },
      { path: 'inscriptions/accueil', element: <WelcomeSettingsPage /> },
      { path: 'inscriptions/:id', element: <EnrollmentDetailPage /> },

      // Émargement
      { path: 'sessions/:id/emargement', element: <AttendancePage /> },

      // Devis
      { path: 'devis', element: <QuotesListPage /> },
      { path: 'devis/new', element: <QuoteEditPage /> },
      { path: 'devis/:id', element: <QuoteDetailPage /> },

      // Conventions
      { path: 'conventions', element: <ConventionsListPage /> },
      { path: 'conventions/:id', element: <ConventionDetailPage /> },

      // Documents
      { path: 'certificats', element: <CertificatesPage /> },
      { path: 'documents', element: <DocumentsPage /> },

      // Financements
      { path: 'financements', element: <FundingListPage /> },
      { path: 'financements/:id', element: <FundingDetailPage /> },

      // Évaluations
      { path: 'evaluations', element: <EvaluationsListPage /> },
      { path: 'evaluations/:id', element: <EvaluationDetailPage /> },

      // Qualité
      { path: 'qualiopi', element: <QualiopiDashboardPage /> },
      { path: 'reclamations', element: <ComplaintsPage /> },
      { path: 'reclamations/:id', element: <ComplaintDetailPage /> },
      { path: 'ameliorations', element: <ImprovementActionsPage /> },
      { path: 'apprentissage', element: <ApprenticeshipPage /> },
      { path: 'examens', element: <ExamsPage /> },
      { path: 'accompagnement', element: <SupportPage /> },
      { path: 'insertion', element: <InsertionPage /> },
      { path: 'handicap', element: <DisabilityPage /> },
      { path: 'partenaires', element: <PartnersPage /> },
      { path: 'absences', element: <AbsencesPage /> },
      { path: 'certifications', element: <CertificationsPage /> },
      { path: 'ressources', element: <ResourcesPage /> },
      { path: 'statistiques', element: <StatisticsPage /> },
      { path: 'equipe', element: <TeamPage /> },
      { path: 'revues', element: <QualityReviewsPage /> },
      { path: 'sous-traitants', element: <SubcontractorsPage /> },
      { path: 'sous-traitants/:id', element: <SubcontractorDetailPage /> },

      // Veille réglementaire
      { path: 'veille', element: <VeilleReglementairePage /> },

      // Audit trail (admin + gestionnaire uniquement)
      { path: 'audit', element: <AuditLogPage /> },

      // BPF (Cerfa 10443)
      { path: 'bpf', element: <BPFListPage /> },
      { path: 'bpf/:year', element: <BPFDetailPage /> },

      // Comptabilité (export FEC)
      { path: 'comptabilite', element: <AccountingPage /> },

      // Paramètres
      { path: 'profil', element: <ProfilePage /> },
      { path: 'alertes', element: <AlertSettingsPage /> },
      { path: 'abonnement', element: <BillingPage /> },
      { path: 'parametres', element: <SettingsPage /> },
      { path: 'parametres/emails', element: <EmailTemplatesPage /> },

      // Placeholders for future modules
      { path: 'paiements', element: <PaymentsPage /> },
    ],
  },

  // Portail Apprenant (apprenant / apprenti)
  {
    path: '/mon-espace',
    element: (
      <RequireAuth allowedRoles={['apprenant', 'apprenti']}>
        <PortalLayout
          title="Espace Apprenant"
          navItems={[
            { label: 'Tableau de bord', href: '/mon-espace', icon: LayoutDashboard },
            { label: 'Mes formations', href: '/mon-espace/formations', icon: BookOpen },
            { label: 'Documents', href: '/mon-espace/documents', icon: FileText },
            { label: 'Certificats', href: '/mon-espace/certificats', icon: Award },
            { label: 'Évaluations', href: '/mon-espace/evaluations', icon: CheckCircle2 },
          ]}
        />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <LearnerDashboardPage /> },
      { path: 'formations', element: <LearnerDashboardPage /> },
      { path: 'formations/:id', element: <LearnerFormationDetailPage /> },
      { path: 'documents', element: <LearnerDocumentsPage /> },
      { path: 'certificats', element: <LearnerCertificatesPage /> },
      { path: 'evaluations', element: <LearnerEvaluationsPage /> },
      { path: 'profil', element: <ProfilePage /> },
    ],
  },

  // Portail Entreprise
  {
    path: '/espace-entreprise',
    element: (
      <RequireAuth allowedRoles={['entreprise']}>
        <PortalLayout
          title="Espace Entreprise"
          navItems={[
            { label: 'Tableau de bord', href: '/espace-entreprise', icon: LayoutDashboard },
            { label: 'Collaborateurs', href: '/espace-entreprise/collaborateurs', icon: Users },
            { label: 'Apprentis', href: '/espace-entreprise/apprentis', icon: Repeat },
            { label: 'Formations', href: '/espace-entreprise/formations', icon: GraduationCap },
            { label: 'Factures', href: '/espace-entreprise/factures', icon: FileText },
            { label: 'Financements', href: '/espace-entreprise/financements', icon: Wallet },
            { label: 'Documents', href: '/espace-entreprise/documents', icon: FolderOpen },
          ]}
        />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <CompanyDashboardPage /> },
      { path: 'apprentis', element: <CompanyApprenticesPage /> },
      { path: 'collaborateurs', element: <CompanyCollaboratorsPage /> },
      { path: 'formations', element: <CompanyFormationsPage /> },
      { path: 'factures', element: <CompanyInvoicesPage /> },
      { path: 'financements', element: <CompanyFundingPage /> },
      { path: 'documents', element: <CompanyDocumentsPage /> },
      { path: 'profil', element: <ProfilePage /> },
    ],
  },

  // Catch all — 404
  { path: '*', element: publicElement(NotFoundPage) },
])
