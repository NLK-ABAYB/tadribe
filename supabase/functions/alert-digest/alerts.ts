// Wording of the alerts counted by my_alerts() (migration 056). No Deno dependency: the application imports it too.

/** One row of my_alerts(). */
export interface AlertRow {
  kind: string
  count: number
  /** What the single matching record, survey type, year or date is, when the link or the text needs it. */
  target: string | null
  days: number | null
}

export interface AlertKind {
  kind: string
  title: string
  /** Default notice, for the alerts that have one. Same values as in my_alerts(). */
  days?: number
  /** Only counted for the administrator and the manager. */
  managersOnly?: boolean
  /** Cannot be switched off. */
  locked?: boolean
  label: (row: AlertRow) => string
  href: (target: string | null) => string
}

const s = (count: number) => (count > 1 ? 's' : '')
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'UTC' }) : '')
const under = (days: number | null) => (days ? `sous ${days} jour${s(days)}` : 'aujourd’hui')
const oneOr = (path: string) => (target: string | null) => (target ? `${path}/${target}` : path)

const SURVEYS: Record<string, string> = {
  satisfaction_froid: 'à froid à envoyer',
  satisfaction_entreprise: 'à envoyer aux entreprises',
  satisfaction_financeur: 'à envoyer aux financeurs',
  evaluation_enseignements: 'sur les cours à envoyer aux apprentis',
}

/** The most urgent first. */
export const ALERT_KINDS: AlertKind[] = [
  {
    kind: 'signalement',
    title: 'Signalement sans suite',
    managersOnly: true,
    locked: true,
    label: ({ count }) => `${count} signalement${s(count)} à traiter sans délai`,
    href: () => '/dashboard/accompagnement',
  },
  {
    kind: 'examen',
    title: 'Inscription à un examen à faire',
    days: 14,
    label: ({ count, days }) => `${count} inscription${s(count)} à un examen à faire ${under(days)}`,
    href: () => '/dashboard/examens',
  },
  {
    kind: 'facture',
    title: 'Facture en retard de paiement',
    label: ({ count }) => `${count} facture${s(count)} en retard de paiement`,
    href: () => '/dashboard/paiements',
  },
  {
    kind: 'echeance',
    title: 'Échéance d’un particulier à facturer',
    days: 7,
    label: ({ count }) => `${count} échéance${s(count)} de particulier à facturer`,
    href: oneOr('/dashboard/inscriptions'),
  },
  {
    kind: 'absence',
    title: 'Absent à relancer',
    label: ({ count }) => `${count} absent${s(count)} à relancer`,
    href: () => '/dashboard/absences',
  },
  {
    kind: 'financement_depot',
    title: 'Dossier de financement à déposer',
    days: 14,
    label: ({ count, days }) => `${count} dossier${s(count)} de financement à déposer ${under(days)}`,
    href: () => '/dashboard/financements',
  },
  {
    kind: 'convocation',
    title: 'Convocation à envoyer avant une session',
    days: 10,
    label: ({ count, days }) => `${count} convocation${s(count)} à envoyer : la session commence ${under(days)}`,
    href: oneOr('/dashboard/sessions'),
  },
  {
    kind: 'reclamation',
    title: 'Réclamation à prendre en charge',
    label: ({ count }) => `${count} réclamation${s(count)} à prendre en charge`,
    href: () => '/dashboard/reclamations',
  },
  {
    kind: 'amelioration',
    title: 'Action d’amélioration en retard',
    label: ({ count }) => `${count} action${s(count)} d’amélioration en retard`,
    href: () => '/dashboard/ameliorations',
  },
  {
    kind: 'questionnaire',
    title: 'Questionnaire de satisfaction à envoyer',
    label: ({ count, target }) => `${count} questionnaire${s(count)} ${SURVEYS[target ?? ''] ?? 'à envoyer'}`,
    href: (target) => `/dashboard/evaluations?type=${target}`,
  },
  {
    kind: 'bpf',
    title: 'Bilan pédagogique et financier à déclarer',
    days: 60,
    managersOnly: true,
    label: ({ target }) => `Bilan pédagogique et financier ${target} à déclarer avant le 31 mai ${Number(target) + 1}`,
    href: oneOr('/dashboard/bpf'),
  },
  {
    kind: 'certification',
    title: 'Fin de la certification Qualiopi',
    days: 180,
    managersOnly: true,
    label: ({ target }) => `Certification Qualiopi valable jusqu’au ${day(target)} : renouvellement à prévoir`,
    href: () => '/dashboard/qualiopi',
  },
  {
    kind: 'devis',
    title: 'Devis qui arrive à échéance',
    days: 7,
    label: ({ count, days }) => `${count} devis sans réponse, fin de validité ${under(days)}`,
    href: oneOr('/dashboard/devis'),
  },
  {
    kind: 'liste_attente',
    title: 'Place libre pour la liste d’attente',
    label: ({ count }) =>
      count > 1
        ? `${count} sessions ont une place à proposer à la liste d’attente`
        : 'Une session a une place à proposer à la liste d’attente',
    href: oneOr('/dashboard/sessions'),
  },
  {
    kind: 'sous_traitant',
    title: 'Fin du contrat d’un sous-traitant',
    days: 30,
    label: ({ count, days }) => `${count} contrat${s(count)} de sous-traitance terminé${s(count)} ou à renouveler ${under(days)}`,
    href: oneOr('/dashboard/sous-traitants'),
  },
  {
    kind: 'cv',
    title: 'CV de formateur à mettre à jour',
    label: ({ count }) => `${count} CV de formateur${s(count)} à mettre à jour (plus d’un an ou absent)`,
    href: () => '/dashboard/formateurs',
  },
  {
    kind: 'remplissage',
    title: 'Session en cours peu remplie',
    label: ({ count }) => `${count} session${s(count)} en cours remplie${s(count)} à moins de 50 %`,
    href: oneOr('/dashboard/sessions'),
  },
  {
    kind: 'financement_attente',
    title: 'Dossier de financement en attente de réponse',
    label: ({ count }) => `${count} dossier${s(count)} de financement en attente de réponse`,
    href: () => '/dashboard/financements',
  },
]

export interface Alert {
  label: string
  href: string
}

export function describeAlerts(rows: AlertRow[]): Alert[] {
  return ALERT_KINDS.flatMap((kind) =>
    rows.filter((row) => row.kind === kind.kind).map((row) => ({ label: kind.label(row), href: kind.href(row.target) })),
  )
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (c) => ESCAPES[c])

export function buildDigest(firstName: string, rows: AlertRow[], siteUrl: string): { subject: string; html: string } | null {
  const alerts = describeAlerts(rows)
  if (alerts.length === 0) return null
  const items = alerts
    .map(({ label, href }) => `<li style="margin:0 0 10px"><a href="${escapeHtml(siteUrl + href)}" style="color:#1f5b45">${escapeHtml(label)}</a></li>`)
    .join('')
  return {
    subject: alerts.length > 1 ? `Tadribe : ${alerts.length} points à traiter` : `Tadribe : ${alerts[0].label}`,
    html: `<div style="font-family:sans-serif;line-height:1.5;color:#222">
<p>Bonjour ${escapeHtml(firstName)},</p>
<p>Voici ce qui vous attend :</p>
<ul style="padding-left:20px">${items}</ul>
<p style="font-size:13px;color:#666">Vous recevez ce résumé parce que vous l’avez demandé. <a href="${escapeHtml(siteUrl)}/dashboard/alertes" style="color:#666">Le modifier ou l’arrêter</a></p>
</div>`,
  }
}
