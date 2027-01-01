import { Link } from 'react-router-dom'
import { FOUNDER_PLAN, PLANS, SIGNATURE_LIVE } from '../../../supabase/functions/billing/plans'
import { LegalPage, List, Mail, Section } from './LegalPages'

/** When these terms change, also change TERMS_VERSION in supabase/functions/billing/plans.ts. */
export function SalesTermsPage() {
  return (
    <LegalPage title="Conditions de vente" intro="Ce que comprend Tadribe, son prix, et comment arrêter.">
      {(publisher) => (
        <>
          <Section title="1. À qui s’adressent ces conditions">
            <p>
              Elles s’appliquent entre {publisher.name} ({publisher.registration}, {publisher.address}) et tout professionnel qui
              ouvre un espace Tadribe pour son activité de formation. Tadribe n’est pas vendu aux particuliers. Créer un organisme
              ou choisir une offre vaut acceptation de ces conditions.
            </p>
          </Section>
          <Section title="2. Le service">
            <p>
              Tadribe est un logiciel en ligne pour gérer un organisme de formation : clients, sessions, émargement, documents,
              factures, financements et suivi de la qualité.
            </p>
            <List
              items={[
                'Tadribe aide à préparer un audit. Il ne délivre pas la certification Qualiopi et ne garantit pas son obtention.',
                'Les modèles de documents, les calculs et les fiches de veille sont des aides. Le client les relit et reste responsable de ses contrats, factures et déclarations.',
                'Les textes proposés par l’intelligence artificielle peuvent contenir des erreurs. Ils doivent être vérifiés avant usage. Le nombre de propositions est limité chaque mois.',
                SIGNATURE_LIVE
                  ? 'Le nombre de signatures électroniques à distance comprises chaque mois est indiqué dans chaque offre. Une demande annulée compte.'
                  : 'La signature électronique à distance n’est pas encore ouverte. Le nombre d’envois annoncé dans chaque offre s’appliquera à son ouverture.',
              ]}
            />
          </Section>
          <Section title="3. Essai gratuit">
            <p>
              Chaque nouvel organisme dispose d’un mois d’essai gratuit, sans carte bancaire. Sans choix d’une offre, rien n’est
              facturé. L’essai est réservé à un seul espace par organisme.
            </p>
          </Section>
          <Section title="4. Prix">
            <List
              items={[
                ...PLANS.map(
                  (plan) => `${plan.name} : ${plan.month} € par mois ou ${plan.year} € par an. ${plan.features.slice(0, 2).join('. ')}.`,
                ),
                `${FOUNDER_PLAN.name} : ${FOUNDER_PLAN.year} € par an, pour les 20 premiers abonnés, avec le contenu de l’offre Indépendant. Ce prix ne change pas tant que l’abonnement n’est pas interrompu et que l’offre n’est pas modifiée.`,
              ]}
            />
            <p>
              {publisher.vatNumber
                ? 'Ces prix sont hors taxes, la TVA s’ajoute.'
                : 'TVA non applicable, article 293 B du CGI. Si l’éditeur devient redevable de la TVA, elle s’ajoutera à ces prix, après information du client.'}
            </p>
            <p>
              Toute hausse de prix est annoncée par email au moins 60 jours avant et ne s’applique qu’au renouvellement suivant. Le
              client peut résilier avant cette date.
            </p>
          </Section>
          <Section title="5. Paiement">
            <p>
              L’abonnement se paie d’avance, chaque mois ou chaque année, par prélèvement automatique sur le moyen de paiement
              enregistré chez Stripe. Si une offre est choisie pendant l’essai, le premier paiement a lieu à la fin de l’essai, ou
              immédiatement s’il reste environ deux jours ou moins. Les factures sont disponibles en ligne. Aucun escompte n’est
              accordé pour paiement anticipé.
            </p>
            <p>
              En cas de retard, des pénalités sont dues dès le lendemain de l’échéance, au taux d’intérêt de la Banque centrale
              européenne majoré de 10 points, ainsi qu’une indemnité forfaitaire de 40 € pour frais de recouvrement. Si le paiement
              échoue malgré plusieurs tentatives, l’abonnement est arrêté et l’article 7 s’applique.
            </p>
          </Section>
          <Section title="6. Durée et résiliation">
            <p>
              L’abonnement dure un mois ou un an, selon le choix du client, et se renouvelle pour la même durée. Le client peut le
              résilier à tout moment depuis la page Abonnement, sans frais ni justification. La résiliation prend effet à la fin de la
              période déjà payée, qui n’est pas remboursée.
            </p>
            <p>
              L’éditeur peut mettre fin au service avec un préavis de trois mois par email. Il rembourse alors la période payée et non
              utilisée. Si l’une des parties manque gravement à ses obligations, l’autre peut mettre fin au contrat 15 jours après une
              mise en demeure restée sans effet. Si le manquement vient de l’éditeur, la période non utilisée est remboursée.
            </p>
          </Section>
          <Section title="7. Après la fin de l’essai ou de l’abonnement">
            <p>
              Le client ne peut plus créer d’entreprise, de stagiaire, de formation, de session, d’inscription ni de devis. Pendant
              trois mois au moins, il peut encore lire et exporter ses données et terminer les formations en cours. Ensuite, l’éditeur
              supprime l’espace, après l’avoir prévenu par email au moins 30 jours avant. Le client peut demander une suppression plus
              rapide.
            </p>
            <p>
              Il appartient au client d’exporter et de conserver les documents qu’il doit garder, par exemple ses factures, ses
              feuilles d’émargement et ses preuves d’audit.
            </p>
          </Section>
          <Section title="8. Obligations du client">
            <List
              items={[
                'Donner des informations exactes et garder ses accès confidentiels. Un compte sert à une seule personne.',
                'Respecter la loi, en particulier informer ses stagiaires de l’usage de leurs données.',
                'Ne pas revendre le service, ni chercher à contourner ses limites ou sa sécurité.',
              ]}
            />
          </Section>
          <Section title="9. Données">
            <p>
              Le client reste propriétaire de ses données. L’éditeur les traite pour son compte, selon l’accord de{' '}
              <Link to="/sous-traitance" className="text-primary underline">
                traitement des données
              </Link>
              , qui fait partie du contrat.
            </p>
          </Section>
          <Section title="10. Disponibilité et assistance">
            <p>
              L’éditeur fait de son mieux pour que le service soit accessible en permanence, sans garantir l’absence d’interruption,
              par exemple pour une mise à jour ou une panne d’un prestataire. L’assistance se fait par email à{' '}
              <Mail to={publisher.email} />.
            </p>
          </Section>
          <Section title="11. Responsabilité">
            <p>
              L’éditeur répond des dommages directs causés par sa faute, dans la limite des sommes payées par le client au cours des
              douze derniers mois. Il ne répond pas des pertes indirectes, comme un manque à gagner ou le refus d’un financement. Ces
              limites ne s’appliquent ni en cas de faute lourde ou intentionnelle, ni lorsque la loi l’interdit.
            </p>
          </Section>
          <Section title="12. Changement des conditions et droit applicable">
            <p>
              Toute modification est annoncée par email au moins 30 jours avant. Si elle ne convient pas au client, il peut résilier
              avant son entrée en vigueur. Le droit français s’applique. En cas de désaccord, les parties cherchent d’abord une
              solution amiable, puis saisissent le tribunal compétent.
            </p>
          </Section>
        </>
      )}
    </LegalPage>
  )
}
