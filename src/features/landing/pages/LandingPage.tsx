import { Link } from 'react-router-dom'
import { LegalLinks } from '@/features/legal/LegalLinks'
import { Check, ChevronDown, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/brand/BrandMark'
import { PricingSection } from '@/features/billing/PricingSection'
import { ProductVideo } from '../ProductVideo'
import { PeopleGroup, PersonAvatar, type PersonName } from '@/components/brand/People'

const STEPS = [
  {
    title: 'Le client dit oui',
    text: 'Le devis devient convention sans ressaisie. Entreprise, formation et montants suivent.',
    documents: ['Devis', 'Convention'],
  },
  {
    title: 'Les stagiaires s’inscrivent',
    text: 'Positionnement, besoins d’adaptation et financement CPF, OPCO ou France Travail dans une même fiche.',
    documents: ['Fiche d’inscription', 'Dossier de financement'],
  },
  {
    title: 'La session a lieu',
    text: 'Vous affichez le QR code du créneau, chacun signe depuis son téléphone.',
    documents: ['Feuille d’émargement'],
  },
  {
    title: 'Le dossier se referme',
    text: 'Évaluations, certificats et factures partent des informations déjà saisies.',
    documents: ['Évaluation', 'Certificat', 'Facture'],
  },
]

const INDICATORS = [
  { number: 1, label: 'Information du public' },
  { number: 2, label: 'Résultats' },
  { number: 4, label: 'Analyse du besoin' },
  { number: 6, label: 'Contenus et modalités' },
  { number: 8, label: 'Positionnement' },
  { number: 9, label: 'Conditions de déroulement' },
  { number: 12, label: 'Engagement et abandons' },
  { number: 21, label: 'Compétences des formateurs' },
  { number: 26, label: 'Réseau handicap' },
  { number: 30, label: 'Recueil des appréciations' },
  { number: 31, label: 'Réclamations' },
  { number: 32, label: 'Amélioration continue' },
]

const SPACES: { person: PersonName; who: string; text: string }[] = [
  { person: 'samira', who: 'L’équipe administrative', text: 'pilote les sessions, les factures, les financements et le BPF.' },
  { person: 'marc', who: 'Le formateur', text: 'retrouve ses sessions et ses apprenants, et suit l’émargement.' },
  { person: 'lea', who: 'L’apprenant', text: 'consulte son parcours, répond aux évaluations et télécharge ses certificats.' },
  { person: 'paul', who: 'L’entreprise cliente', text: 'suit ses salariés, ses factures et ses dossiers de financement.' },
]

const QUESTIONS = [
  {
    question: 'Que se passe-t-il à la fin du mois d’essai ?',
    answer: 'Rien n’est prélevé : aucune carte n’est demandée à l’inscription. Sans abonnement, vous pouvez toujours lire, exporter et terminer les formations en cours, mais plus en créer de nouvelles.',
  },
  {
    question: 'Mes stagiaires doivent-ils créer un compte pour signer ?',
    answer: 'Non. Ils scannent le QR code du créneau, choisissent leur nom et signent au doigt. Le lien ne fonctionne que le jour de la session.',
  },
  {
    question: 'Est-ce que Tadribe me donne la certification Qualiopi ?',
    answer: 'Non, seul un organisme certificateur peut la délivrer. Tadribe vous aide à réunir vos preuves et à repérer ce qui manque avant l’audit.',
  },
  {
    question: 'Comment se prépare le bilan pédagogique et financier ?',
    answer: 'Stagiaires, heures et chiffre d’affaires sont calculés à partir de vos sessions et de vos factures. Vous relisez, puis vous reportez les chiffres dans votre déclaration.',
  },
  {
    question: 'Un financeur peut-il vérifier un certificat ?',
    answer: 'Oui. Les PDF générés reçoivent une empreinte numérique, et une page publique permet de contrôler que le fichier n’a pas été modifié.',
  },
]

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-display text-xl font-semibold">
          <BrandMark />
          Tadribe
        </Link>
        <nav aria-label="Compte" className="flex items-center gap-1 sm:gap-2">
          <Button asChild variant="ghost">
            <a href="#tarifs">Tarifs</a>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/login">Connexion</Link>
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link to="/register">Créer mon espace</Link>
          </Button>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-24 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <h1 className="text-[2.75rem] font-semibold leading-[1.04] tracking-tight sm:text-6xl">
              Vous formez. Tadribe tient les papiers en ordre.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground">
              Conventions, émargements, certificats, factures et BPF : tout le dossier de vos formations au même endroit,
              prêt à montrer le jour de l’audit Qualiopi.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" variant="apricot">
                <Link to="/register">Créer mon espace</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <a href="#video">Voir la vidéo</a>
              </Button>
            </div>
          </div>
          <AttendanceSheet />
        </section>

        <section id="video" className="scroll-mt-6 border-t py-24">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">Une formation de A à Z, en deux minutes</h2>
            <ProductVideo className="mt-10" />
          </div>
        </section>

        <section id="parcours" className="scroll-mt-6 border-y bg-card py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
              Une session, un seul dossier qui se remplit au fil de l’eau
            </h2>
            <ol className="mt-14 grid gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex flex-col">
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display font-semibold text-primary-foreground">
                      {index + 1}
                    </span>
                    {index < STEPS.length - 1 && <span className="hidden h-0.5 flex-1 rounded-full bg-border lg:block" />}
                  </div>
                  <h3 className="mt-5 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {step.documents.map((document) => (
                      <li key={document} className="rounded-full bg-apricot-soft px-3 py-1 text-sm font-medium text-apricot-ink">
                        {document}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-primary py-24 text-primary-foreground">
          <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Avant l’auditeur, c’est vous qui voyez ce qui manque
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-primary-foreground/85">
                Les 33 indicateurs du référentiel Qualiopi de novembre 2026 sont dans votre tableau de bord. La plupart se
                calculent à partir de vos données, les autres vous rappellent les preuves à réunir. Pour chacun, vous savez où vous en êtes et quoi faire ensuite.
              </p>
            </div>
            <ul className="grid gap-x-8 sm:grid-cols-2">
              {INDICATORS.map((indicator) => (
                <li key={indicator.number} className="flex items-baseline gap-3 border-b border-primary-foreground/20 py-3">
                  <span className="w-7 shrink-0 font-display text-lg font-semibold tabular-nums text-apricot">
                    {indicator.number}
                  </span>
                  {indicator.label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
          <h2 className="max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Chacun son espace, sans vous écrire pour tout</h2>
          <ul className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {SPACES.map((space) => (
              <li key={space.who} className="flex items-center gap-5">
                <PersonAvatar name={space.person} className="h-20 w-20" />
                <p className="text-lg leading-relaxed text-muted-foreground">
                  <strong className="font-semibold text-foreground">{space.who}</strong> {space.text}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <PricingSection />

        <section className="border-t bg-card py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Vos questions</h2>
            <div className="divide-y border-y">
              {QUESTIONS.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-md py-5 text-lg font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                  </summary>
                  <p className="max-w-prose pb-6 leading-relaxed text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="overflow-hidden bg-apricot-soft pt-20 text-center">
          <div className="mx-auto max-w-2xl px-5">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">Votre prochaine session peut commencer ici</h2>
            <p className="mt-4 text-lg text-apricot-ink">Un mois d’essai gratuit, sans carte bancaire. Votre SIRET suffit pour ouvrir votre espace.</p>
            <Button asChild size="lg" className="mt-8">
              <Link to="/register">Créer mon espace</Link>
            </Button>
          </div>
          <PeopleGroup className="mx-auto mt-10 block w-full max-w-xl px-5" />
        </section>
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted-foreground sm:px-8">
        <p>© {new Date().getFullYear()} Tadribe, le CRM des organismes de formation</p>
        <LegalLinks />
        <Link to="/login" className="hover:text-foreground">Connexion</Link>
      </footer>
    </div>
  )
}

const ATTENDEES: { person: PersonName; name: string; signature: string }[] = [
  { person: 'ines', name: 'Inès', signature: 'M4 24c8-20 14-20 12-4s6 8 12-2 8 10 14 2 10-8 14 0 12 2 20-6' },
  { person: 'awa', name: 'Awa', signature: 'M4 26 16 6l8 20M10 18h12c8-6 8 8 14 2s6-6 10 0 14 4 26-8' },
  { person: 'paul', name: 'Paul', signature: 'M8 28V8c16-6 18 12 2 12 14 2 16 8 22 0s6 8 12 2 8-16 10-14-8 20 20 12' },
]

function AttendanceSheet() {
  return (
    <figure className="relative mx-auto w-full max-w-md pb-24">
      <div className="rounded-2xl border bg-card p-6 shadow-[0_24px_60px_-30px_hsl(var(--primary)/0.45)]">
        <p className="font-display text-lg font-semibold">Feuille d’émargement</p>
        <p className="text-sm text-muted-foreground">Prendre la parole en public, matin</p>
        <ul className="mt-5 divide-y">
          {ATTENDEES.map((attendee, index) => (
            <li key={attendee.name} className="flex items-center gap-3 py-3">
              <PersonAvatar name={attendee.person} className="h-11 w-11" />
              <span className="flex-1 font-medium">{attendee.name}</span>
              <svg viewBox="0 0 82 34" aria-hidden="true" className="h-9 w-24 text-primary">
                <path
                  d={attendee.signature}
                  pathLength={1}
                  className="signature-stroke"
                  style={{ animationDelay: `${0.4 + index * 0.6}s` }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </li>
          ))}
          <li className="flex items-center gap-3 py-3">
            <PersonAvatar name="lea" className="h-11 w-11" />
            <span className="font-medium">Léa</span>
          </li>
        </ul>
      </div>

      <div className="absolute bottom-0 right-3 w-40 rounded-[1.6rem] border-[5px] border-foreground bg-card p-3 text-center sm:-right-6">
        <QrCode className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
        <p className="mt-1.5 text-sm font-semibold">À vous, Léa</p>
        <div className="mt-2 h-10 rounded-lg border-2 border-dashed border-input" />
        <p className="mt-2 flex items-center justify-center gap-1 rounded-lg bg-primary py-1.5 text-xs font-semibold text-primary-foreground">
          <Check className="h-3 w-3" aria-hidden="true" />
          Signer
        </p>
      </div>
      <figcaption className="sr-only">
        Exemple de feuille d’émargement : trois participants ont signé, la quatrième signe depuis son téléphone.
      </figcaption>
    </figure>
  )
}
