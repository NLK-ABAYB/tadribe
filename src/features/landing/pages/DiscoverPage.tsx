import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { BrandMark } from '@/components/brand/BrandMark'
import { PricingSection } from '@/features/billing/PricingSection'
import { LegalLinks } from '@/features/legal/LegalLinks'
import { ProductVideo } from '../ProductVideo'

const REASONS = [
  {
    title: 'Vous saisissez une seule fois',
    text: 'Le devis devient convention, puis certificat et facture. Le bilan pédagogique se calcule à partir des mêmes informations.',
  },
  {
    title: 'Vous voyez ce qui manque avant l’audit',
    text: 'Les 33 indicateurs Qualiopi sont suivis dans votre tableau de bord, avec la prochaine chose à faire pour chacun.',
  },
  {
    title: 'Vos stagiaires signent sans compte',
    text: 'Un QR code affiché en salle, un prénom à choisir, une signature au doigt. La feuille d’émargement se remplit seule.',
  },
]

/** Where prospecting emails lead: the video first, then a single thing to do. */
export function DiscoverPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 font-display text-xl font-semibold">
          <BrandMark />
          Tadribe
        </Link>
        <Button asChild variant="ghost">
          <Link to="/login">Connexion</Link>
        </Button>
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-5 pb-20 pt-6 text-center sm:px-8">
          <h1 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.06] tracking-tight sm:text-6xl">
            Le dossier de vos formations, prêt avant l’audit
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
            Découvrez en deux minutes comment Tadribe suit une formation, du premier devis au bilan pédagogique.
          </p>
          <ProductVideo className="mt-10" />
          <Button asChild size="lg" variant="apricot" className="mt-10">
            <Link to="/register">Essayer gratuitement pendant un mois</Link>
          </Button>
          <p className="mt-3 text-sm text-muted-foreground">Sans carte bancaire. Votre SIRET suffit.</p>
        </section>

        <section className="border-t bg-card py-20">
          <ul className="mx-auto grid max-w-5xl gap-10 px-5 sm:px-8 md:grid-cols-3">
            {REASONS.map((reason) => (
              <li key={reason.title}>
                <h2 className="text-xl font-semibold">{reason.title}</h2>
                <p className="mt-2 leading-relaxed text-muted-foreground">{reason.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <PricingSection />
      </main>

      <footer className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 border-t px-5 py-8 text-sm text-muted-foreground sm:px-8">
        <p>© {new Date().getFullYear()} Tadribe</p>
        <LegalLinks />
      </footer>
    </div>
  )
}
