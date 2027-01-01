import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/brand/BrandMark'
import { NotFoundPage } from '@/components/shared/NotFoundPage'
import { formatDay } from '@/lib/dates'
import { LegalLinks } from './LegalLinks'
import { PROCESSORS, PUBLISHER, UPDATED_ON, type Publisher } from './publisher'

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: (publisher: Publisher) => ReactNode }) {
  if (!PUBLISHER) return <NotFoundPage />
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto max-w-3xl px-5 py-6 sm:px-8">
        <Link to="/" className="flex w-fit items-center gap-2.5 font-display text-xl font-semibold">
          <BrandMark />
          Tadribe
        </Link>
      </header>
      <main className="mx-auto max-w-3xl px-5 pb-16 pt-8 sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-muted-foreground">{intro}</p>
        <div className="mt-10 space-y-10">{children(PUBLISHER)}</div>
        <p className="mt-12 text-sm text-muted-foreground">Dernière mise à jour : {formatDay(UPDATED_ON)}</p>
      </main>
      <footer className="mx-auto max-w-3xl px-5 pb-10 sm:px-8">
        <LegalLinks />
      </footer>
    </div>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 leading-relaxed">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  )
}

export const Mail = ({ to }: { to: string }) => (
  <a href={`mailto:${to}`} className="text-primary underline">
    {to}
  </a>
)

function Processors() {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {PROCESSORS.map(({ name, role, place, safeguard }) => (
        <li key={name} className="space-y-1 p-4">
          <p className="font-semibold">{name}</p>
          <p>{role}</p>
          <p className="text-sm text-muted-foreground">{[place, safeguard].filter(Boolean).join(' · ')}</p>
        </li>
      ))}
    </ul>
  )
}

export function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales" intro="Qui publie et qui héberge Tadribe.">
      {(publisher) => (
        <>
          <Section title="Éditeur">
            <p>
              {publisher.name}
              {publisher.legalForm && <>, {publisher.legalForm}</>}
              <br />
              {publisher.address}
              <br />
              {publisher.registration}
              {publisher.vatNumber && (
                <>
                  <br />
                  TVA intracommunautaire : {publisher.vatNumber}
                </>
              )}
            </p>
            <p>
              Téléphone : {publisher.phone}
              <br />
              Email : <Mail to={publisher.email} />
            </p>
            <p>Directeur de la publication : {publisher.director}</p>
          </Section>
          <Section title="Hébergement">
            <p>
              Site et application : Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis,{' '}
              <Mail to="privacy@vercel.com" />
            </p>
            <p>
              Base de données et fichiers : Supabase, données hébergées en Irlande, <Mail to="privacy@supabase.io" />
            </p>
          </Section>
          <Section title="Propriété intellectuelle">
            <p>
              Le nom, les textes, les illustrations et le code de Tadribe ne peuvent pas être repris sans accord écrit. Les
              contenus ajoutés par un organisme de formation restent les siens.
            </p>
            <p>La voix de la vidéo de présentation est une voix de synthèse. Les personnes et les chiffres montrés sont fictifs.</p>
          </Section>
        </>
      )}
    </LegalPage>
  )
}

export function PrivacyPage() {
  return (
    <LegalPage title="Confidentialité" intro="Quelles données Tadribe utilise, pourquoi, et comment exercer vos droits.">
      {(publisher) => (
        <>
          <Section title="Vous suivez une formation, ou votre entreprise y inscrit des salariés">
            <p>
              Votre organisme de formation décide des données qu’il enregistre et de leur durée de conservation. Tadribe les
              héberge pour son compte. Pour les consulter, les corriger ou les faire supprimer, adressez-vous à lui. Si vous nous
              écrivez, nous lui transmettons votre demande.
            </p>
          </Section>
          <Section title="Vous avez un compte Tadribe">
            <p>
              {publisher.name} est responsable des données de votre compte : nom, email, téléphone si vous l’indiquez, rôle,
              organisme, mot de passe chiffré et dates de connexion.
            </p>
            <List
              items={[
                'Ouvrir votre compte, vous connecter et vous répondre : c’est nécessaire au contrat. Sans ces données, le compte ne peut pas exister.',
                'Protéger le service et garder la trace des modifications importantes : c’est notre intérêt légitime.',
                'Tenir notre comptabilité : c’est une obligation légale.',
              ]}
            />
            <p>
              Ces données sont gardées tant que le compte existe, puis seulement le temps imposé par la loi, par exemple pour les
              factures. Elles ne sont ni vendues ni utilisées pour de la publicité.
            </p>
            <p>
              Le paiement de l’abonnement est confié à Stripe, qui reçoit le nom, l’adresse, le SIRET et l’email de facturation de
              l’organisme. Les numéros de carte sont saisis chez Stripe et ne passent pas par Tadribe.
            </p>
          </Section>
          <Section title="Nous vous avons écrit pour vous présenter Tadribe">
            <p>
              Nous contactons des organismes de formation à leur adresse professionnelle, trouvée sur leur site ou dans un annuaire
              public : c’est notre intérêt légitime. Nous gardons le nom, l’organisme et l’adresse, pendant trois ans au plus après
              le dernier échange. Répondez « stop » et nous ne vous écrirons plus : seule votre adresse est gardée, dans la liste
              des personnes à ne plus contacter.
            </p>
          </Section>
          <Section title="Emails">
            <p>
              Votre organisme peut vous envoyer par email une convocation, un document ou un questionnaire. Tadribe garde la date
              d’envoi, l’adresse et le message. L’ouverture des emails et les clics ne sont pas suivis.
            </p>
          </Section>
          <Section title="Intelligence artificielle">
            <p>
              Un membre de l’équipe peut demander à l’assistant de rédiger une fiche de formation, de résumer une enquête, de
              préparer une réponse à une réclamation ou une revue qualité. Ces textes sont envoyés à Anthropic, qui les supprime en
              principe sous 30 jours et ne s’en sert pas pour entraîner ses modèles sans autorisation.
            </p>
            <List
              items={[
                'Les noms connus de l’organisme, les emails et les téléphones sont masqués avant l’envoi. Un nom inconnu du logiciel peut échapper à ce masquage.',
                'Les commentaires repérés comme touchant à la santé ou au handicap ne sont pas envoyés.',
                'L’assistant propose, une personne relit et valide. Aucune décision n’est prise automatiquement.',
              ]}
            />
          </Section>
          <Section title="Cookies">
            <p>
              Tadribe n’utilise ni cookie publicitaire ni mesure d’audience. Votre navigateur garde seulement de quoi vous laisser
              connecté. C’est indispensable au service, et vous le supprimez en vous déconnectant.
            </p>
          </Section>
          <Section title="Qui reçoit les données">
            <p>
              Les membres autorisés de votre organisme, selon leur rôle, et les prestataires ci-dessous, chacun pour sa seule
              mission.
            </p>
            <Processors />
          </Section>
          <Section title="Vos droits">
            <p>
              Vous pouvez demander à consulter, corriger, supprimer ou récupérer vos données, en limiter l’usage ou vous y opposer.
              Écrivez à <Mail to={publisher.email} />. Nous répondons sous un mois.
            </p>
            <p>
              Si la réponse ne vous convient pas, vous pouvez saisir la{' '}
              <a href="https://www.cnil.fr/fr/plaintes" className="text-primary underline">
                CNIL
              </a>
              .
            </p>
          </Section>
        </>
      )}
    </LegalPage>
  )
}

export function DataProcessingPage() {
  return (
    <LegalPage
      title="Traitement des données"
      intro="Ce à quoi nous nous engageons envers chaque organisme de formation, selon l’article 28 du RGPD."
    >
      {(publisher) => (
        <>
          <Section title="Qui fait quoi">
            <p>
              L’organisme de formation est responsable du traitement : il choisit les données, informe les personnes de leur usage et
              répond à leurs demandes. {publisher.name} est son sous-traitant et n’agit que pour fournir Tadribe.
            </p>
          </Section>
          <Section title="Le traitement">
            <List
              items={[
                'Objet et nature : enregistrer, organiser, conserver, envoyer et supprimer les données nécessaires à la gestion des formations.',
                'Durée : celle de l’utilisation de Tadribe par l’organisme.',
                'Personnes concernées : stagiaires, apprentis, formateurs, membres de l’équipe, contacts des entreprises, des financeurs et des partenaires.',
                'Données : identité, coordonnées, situation professionnelle, parcours et accompagnement, présences et signatures, évaluations, réclamations, contrats, factures et financements.',
                'Données sensibles : besoins liés à un handicap, seulement avec le consentement enregistré de la personne. Leur accès est limité à l’équipe et au formateur concerné.',
              ]}
            />
          </Section>
          <Section title="Nos engagements">
            <List
              items={[
                'Traiter les données uniquement sur instruction documentée de l’organisme, y compris pour un transfert hors de l’Union européenne, sauf obligation légale. L’utilisation de Tadribe et ses réglages valent instruction.',
                'Prévenir l’organisme si une instruction nous paraît contraire à la loi.',
                'Réserver l’accès aux personnes qui en ont besoin et qui sont tenues à la confidentialité.',
                'Protéger les données : connexions chiffrées, séparation des organismes dans la base, droits selon le rôle, journal des modifications importantes.',
                'Aider l’organisme à répondre aux demandes des personnes, à assurer la sécurité et à mener une analyse d’impact si elle est nécessaire.',
                'Le prévenir sans délai injustifié de toute violation de données, avec les informations utiles pour la notifier.',
                'À la fin du contrat, supprimer les données ou les lui rendre, selon son choix, puis détruire les copies, sauf conservation imposée par la loi.',
                'Lui fournir les informations qui prouvent le respect de ces engagements, et permettre des audits.',
              ]}
            />
          </Section>
          <Section title="Sous-traitants ultérieurs">
            <p>
              L’organisme autorise le recours aux prestataires ci-dessous. Nous leur imposons les mêmes obligations et restons
              responsables de leur travail. Nous annonçons tout ajout ou remplacement par email, avant sa mise en place, pour que
              l’organisme puisse s’y opposer.
            </p>
            <Processors />
          </Section>
          <Section title="Contact">
            <p>
              Pour toute question sur les données : <Mail to={publisher.email} />
            </p>
          </Section>
        </>
      )}
    </LegalPage>
  )
}
