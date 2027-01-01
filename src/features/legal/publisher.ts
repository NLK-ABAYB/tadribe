export interface Publisher {
  /** Company name, or first and last name followed by « EI » for a sole trader. */
  name: string
  /** Legal form and share capital, e.g. « SAS au capital de 1 000 € ». */
  legalForm?: string
  /** Trade register entry, e.g. « RCS Lyon 123 456 789 », or the SIREN. */
  registration: string
  vatNumber?: string
  address: string
  phone: string
  email: string
  /** Directeur de la publication. */
  director: string
}

/**
 * Who publishes Tadribe. If null, the legal pages answer « page introuvable » and no link leads to them:
 * an incomplete notice must never go live.
 */
export const PUBLISHER: Publisher | null = {
  name: 'Nabil Lazrak EI',
  legalForm: 'entrepreneur individuel',
  registration: 'SIREN 888 868 288',
  address: '32 avenue de Montréal, 54280 Seichamps',
  phone: '06 28 96 74 15',
  email: 'n.lazrak@lecapcfo.fr',
  director: 'Nabil Lazrak',
}

export const UPDATED_ON = '2027-01-01'

/** Companies that handle data for Tadribe. Keep in step with the services the code really calls. */
export const PROCESSORS: { name: string; role: string; place: string; safeguard?: string }[] = [
  {
    name: 'Supabase',
    role: 'Base de données, fichiers et comptes',
    place: 'Données hébergées en Irlande, société établie hors de l’Union européenne',
    safeguard: 'Clauses contractuelles types de la Commission européenne',
  },
  {
    name: 'Vercel',
    role: 'Diffusion du site et de l’application',
    place: 'États-Unis',
    safeguard: 'Cadre de protection des données Union européenne - États-Unis',
  },
  {
    name: 'Resend',
    role: 'Envoi des emails',
    place: 'États-Unis',
    safeguard: 'Clauses contractuelles types de la Commission européenne',
  },
  {
    name: 'Anthropic Ireland, Limited',
    role: 'Assistant de rédaction et d’analyse, seulement quand un membre de l’équipe le demande',
    place: 'Irlande et États-Unis',
    safeguard: 'Clauses contractuelles types de la Commission européenne',
  },
  {
    name: 'Docusign',
    role: 'Signature électronique, seulement pour les documents envoyés en signature',
    place: 'États-Unis',
  },
]
