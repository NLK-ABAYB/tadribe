/**
 * Note chaque indicateur du référentiel à partir des données du CRM. Ce que le
 * CRM ne peut pas prouver seul reste « partiel » ou « à évaluer » jusqu'à ce que
 * l'organisme l'évalue lui-même : un indicateur n'est jamais déclaré conforme
 * par défaut.
 */

import type { Enums, Tables } from '@/types/supabase'
import { readProgram } from '@/features/catalogue/lib/program'
import { isStrict, REFERENTIAL, type IndicatorReference } from './referential'

export type IndicatorStatus = 'conforme' | 'partiel' | 'non_conforme' | 'a_evaluer' | 'non_applicable' | 'masque'
export type AssessedStatus = 'conforme' | 'partiel' | 'non_conforme' | 'non_applicable'

export type Assessment = Pick<
  Tables<'qualiopi_assessments'>,
  'indicator_number' | 'status' | 'evidence' | 'assessed_at'
>

export interface Indicator extends IndicatorReference {
  status: IndicatorStatus
  score: number // 0..100, 0 tant que l'indicateur est à évaluer
  weight: number
  /** Un respect partiel est déjà une non-conformité majeure. */
  strict: boolean
  /** Ce que montrent les données du CRM. */
  evidence: string
  actions: string[]
  /** Ce que le CRM ne voit pas et que l'organisme doit confirmer. */
  toConfirm?: string
  href?: string
  source: 'crm' | 'organisme'
  assessment: Assessment | null
  /** Évalué il y a plus d'un an. */
  outdated: boolean
}

export interface CriterionSummary {
  criterion: number
  title: string
  indicators: Indicator[]
  score: number | null
}

export const CRITERION_TITLES: Record<number, string> = {
  1: 'Information du public',
  2: 'Objectifs et adaptation des prestations',
  3: 'Accueil, accompagnement, suivi et évaluation',
  4: 'Moyens pédagogiques, techniques et d’encadrement',
  5: 'Qualification et compétences du personnel',
  6: 'Environnement professionnel',
  7: 'Appréciations et réclamations',
}

export const STATUS_LABELS: Record<IndicatorStatus, string> = {
  conforme: 'Conforme',
  partiel: 'Partiel',
  non_conforme: 'Non conforme',
  a_evaluer: 'À évaluer',
  non_applicable: 'Non concerné',
  masque: 'Non visible',
}

/** Plafond tant qu'une partie de la preuve reste à confirmer. */
const UNCONFIRMED_CAP = 60
const ASSESSED_SCORE = { conforme: 100, partiel: 50, non_conforme: 0 }

const pct = (n: number, total: number): number => (total > 0 ? Math.round((n / total) * 100) : 0)
const average = (values: number[]) =>
  values.length > 0 ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : null

export function statusOf(score: number, strict = false): 'conforme' | 'partiel' | 'non_conforme' {
  if (score >= (strict ? 100 : 80)) return 'conforme'
  if (score >= 40) return 'partiel'
  return 'non_conforme'
}

type FormationInput = Pick<
  Tables<'formations'>,
  | 'id' | 'is_active' | 'category' | 'certification_id' | 'objectives' | 'prerequisites' | 'duration_hours'
  | 'duration_days' | 'modality' | 'access_delay' | 'price_ht' | 'teaching_methods' | 'assessment_methods'
  | 'accessibility' | 'program_content' | 'satisfaction_rate' | 'success_rate' | 'completion_rate' | 'insertion_rate'
>

export interface ScoringInput {
  formations: FormationInput[]
  trainers: Pick<Tables<'trainers'>, 'id' | 'is_active' | 'is_internal'>[]
  enrollments: Pick<
    Tables<'enrollments'>,
    | 'id' | 'status' | 'company_id' | 'positioning_done' | 'convocation_sent' | 'welcome_booklet_sent'
    | 'rules_acknowledged' | 'dropout_reason'
  >[]
  evaluations: Pick<Tables<'evaluations'>, 'id' | 'eval_type' | 'is_active'>[]
  analysedEnrollments: Set<string>
  attendedEnrollments: Set<string>
  absencesCount: number
  absencesHandled: number
  adaptationsNeeded: number
  adaptationsDone: number
  certifyingFormations: number
  /** Formations dont le programme couvre toutes les compétences de la certification. */
  alignedFormations: number
  formationsWithResources: Set<string>
  finishedEnrollments: number
  assessedEnrollments: number
  /** Sessions non annulées. */
  sessions: { total: number; withPlace: number; withTrainer: number; remote: number }
  apprenticesCount: number
  /** Parcours d'apprentis commencés, avec livret et visite, avec calendrier de l'alternance, et avec toutes les informations d'arrivée. */
  apprenticeships: { total: number; followed: number; planned: number; informed: number }
  /** Parcours terminés d'une formation certifiante, et ceux inscrits à l'examen. */
  exams: { total: number; registered: number }
  /** Sur les 12 derniers mois. */
  cfa: { councils: number; supportActions: number; insertionActions: number; outcomes: number }
  /** Partenaires en cours, dont ceux qui aident à concevoir les formations, et échanges sur 12 mois. */
  partners: { active: number; designing: number; exchanges: number }
  /** Enquêtes sur les enseignements : avec réponses sur 12 mois, partagées aux formateurs, suivies d'une action. */
  teaching: { answered: number; shared: number; acted: number }
  trainersValidated: Set<string>
  referents: { handicap: boolean; mobilite: boolean }
  /** Partenaires handicap mobilisables. */
  disabilityPartners: number
  disabilityCount: number
  disabilityConsentCount: number
  hasFunding: boolean
  complaintsCount: number
  complaintsResolvedCount: number
  improvementActionsCount: number
  recentReviewsCount: number
  /** Notes de veille des 12 derniers mois, et celles dont on a tiré une conséquence. */
  recentWatch: Record<Enums<'watch_category'>, { total: number; used: number }>
  activeSubcontractors: number
  subcontractorsInOrder: number
  /** Null si le lecteur ne voit pas les formations de toute l'équipe. */
  team: { members: number; trained: number } | null
}

interface AutoResult {
  /** Null : rien dans le CRM ne permet de noter. */
  score: number | null
  evidence: string
  actions: string[]
  applicable?: boolean
  hidden?: boolean
  toConfirm?: string
  href?: string
}

const filled = (value: string | null | undefined) => !!value?.trim()

const PUBLIC_ITEMS: [string, (f: FormationInput) => boolean][] = [
  ['prérequis', (f) => filled(f.prerequisites)],
  ['objectifs', (f) => (f.objectives?.length ?? 0) > 0],
  ['durée', (f) => f.duration_hours != null],
  ['modalité', (f) => filled(f.modality)],
  ['délai d’accès', (f) => filled(f.access_delay)],
  ['tarif', (f) => f.price_ht != null],
  ['méthodes', (f) => filled(f.teaching_methods)],
  ['modalités d’évaluation', (f) => filled(f.assessment_methods)],
  ['accessibilité', (f) => filled(f.accessibility)],
]

const longerThanTwoDays = (f: FormationInput) =>
  f.duration_days != null ? f.duration_days > 2 : f.duration_hours == null || f.duration_hours > 14

function autoResults(input: ScoringInput): Record<number, AutoResult> {
  const formations = input.formations.filter((f) => f.is_active !== false)
  const trainers = input.trainers.filter((t) => t.is_active !== false)
  const enrollments = input.enrollments.filter((e) => e.status !== 'annule')
  const started = enrollments.filter((e) => e.status === 'en_formation' || e.status === 'termine')
  const dropouts = enrollments.filter((e) => e.status === 'abandonne')
  const certifying = formations.filter((f) => f.certification_id != null)
  const hasCfa = formations.some((f) => f.category === 'cfa')
  const hasAlternance = hasCfa || input.apprenticesCount > 0
  const { apprenticeships, partners, teaching } = input

  const share = <T,>(
    items: T[],
    test: (item: T) => boolean,
    evidence: string,
    empty: string,
  ): Pick<AutoResult, 'score' | 'evidence'> => {
    const count = items.filter(test).length
    return items.length > 0
      ? { score: pct(count, items.length), evidence: `${count}/${items.length} ${evidence}` }
      : { score: null, evidence: empty }
  }
  const noFormation = 'Aucune formation active au catalogue'
  const noEnrollment = 'Aucune inscription à ce jour'

  const missing = PUBLIC_ITEMS.filter(([, has]) => !formations.every(has)).map(([label]) => label)
  const itemsFilled = formations.reduce((sum, f) => sum + PUBLIC_ITEMS.filter(([, has]) => has(f)).length, 0)

  const surveyed = (types: Enums<'eval_type'>[]) =>
    input.evaluations.some((e) => types.includes(e.eval_type) && e.is_active !== false)
  const stakeholders = [
    { label: 'stagiaires', done: surveyed(['satisfaction_chaud', 'satisfaction_froid']) },
    ...(enrollments.some((e) => e.company_id != null)
      ? [{ label: 'entreprises', done: surveyed(['satisfaction_entreprise']) }]
      : []),
    ...(input.hasFunding ? [{ label: 'financeurs', done: surveyed(['satisfaction_financeur']) }] : []),
  ]
  const notSurveyed = stakeholders.filter((s) => !s.done).map((s) => s.label)

  const externalTrainers = trainers.filter((t) => t.is_internal === false).length

  const watch = (categories: Enums<'watch_category'>[], topic: string): AutoResult => {
    const total = categories.reduce((sum, c) => sum + input.recentWatch[c].total, 0)
    const used = categories.reduce((sum, c) => sum + input.recentWatch[c].used, 0)
    return {
      score: used > 0 ? 100 : total > 0 ? 50 : 0,
      evidence: `${total} note${total > 1 ? 's' : ''} de veille sur 12 mois, dont ${used} exploitée${used > 1 ? 's' : ''}`,
      actions: [`Ajouter une note de veille ${topic} et écrire ce qu’elle change pour vous`],
      href: '/dashboard/veille',
    }
  }

  const noCfa = 'Aucune formation par apprentissage active au catalogue'
  const noCertifying = 'Aucune formation certifiante active au catalogue'

  const engagement = [
    ...(started.length > 0 ? [pct(started.filter((e) => input.attendedEnrollments.has(e.id)).length, started.length)] : []),
    ...(input.absencesCount > 0 ? [pct(input.absencesHandled, input.absencesCount)] : []),
    ...(dropouts.length > 0 ? [pct(dropouts.filter((e) => filled(e.dropout_reason)).length, dropouts.length)] : []),
  ]
  const engagementApplies = formations.length === 0 || formations.some(longerThanTwoDays)

  return {
    1: {
      score: formations.length === 0 ? 0 : missing.length === 0 ? 100 : Math.min(79, pct(itemsFilled, formations.length * PUBLIC_ITEMS.length)),
      evidence:
        formations.length === 0
          ? noFormation
          : missing.length === 0
            ? `${formations.length} fiche${formations.length > 1 ? 's' : ''} formation avec toutes les informations demandées`
            : `Informations absentes d’au moins une fiche : ${missing.join(', ')}`,
      actions: ['Compléter les informations manquantes sur les fiches formation', 'Vérifier que votre site ou votre plaquette les reprend, sans promesse trompeuse'],
      href: '/dashboard/formations',
    },
    2: {
      ...share(
        formations,
        (f) => [f.satisfaction_rate, f.success_rate, f.completion_rate, f.insertion_rate].some((rate) => rate != null),
        'formations actives avec au moins un taux de résultat',
        noFormation,
      ),
      toConfirm: 'Les taux sont publiés avec leur méthode de calcul.',
      actions: ['Renseigner les taux de résultat des formations', 'Publier ces taux en expliquant comment ils sont calculés'],
      href: '/dashboard/formations',
    },
    3: {
      applicable: certifying.length > 0,
      ...share(certifying, (f) => f.success_rate != null, 'formations certifiantes avec leur taux d’obtention', noCertifying),
      toConfirm: 'Vous publiez aussi le taux de présentation, les blocs, les équivalences, les poursuites d’études et les débouchés.',
      actions: ['Renseigner le taux de réussite des formations certifiantes', 'Publier les suites de parcours et les débouchés'],
      href: '/dashboard/formations',
    },
    4: {
      ...share(enrollments, (e) => input.analysedEnrollments.has(e.id), 'inscriptions avec une analyse des besoins', noEnrollment),
      actions: ['Remplir l’analyse des besoins sur chaque fiche inscription'],
      href: '/dashboard/inscriptions',
    },
    5: {
      ...share(
        formations,
        (f) => (f.objectives?.length ?? 0) > 0 && filled(f.assessment_methods),
        'formations actives avec des objectifs et leurs modalités d’évaluation',
        noFormation,
      ),
      actions: ['Écrire des objectifs mesurables et la façon de les évaluer sur chaque fiche formation'],
      href: '/dashboard/formations',
    },
    6: {
      ...share(
        formations,
        (f) => readProgram(f.program_content).length > 0 && filled(f.teaching_methods),
        'formations actives avec un programme détaillé et des méthodes',
        noFormation,
      ),
      actions: ['Rédiger le programme par modules et les méthodes pédagogiques de chaque formation'],
      href: '/dashboard/formations',
    },
    7: {
      applicable: certifying.length > 0,
      score: certifying.length > 0 ? pct(input.alignedFormations, input.certifyingFormations) : null,
      evidence:
        certifying.length > 0
          ? `${input.alignedFormations}/${input.certifyingFormations} formations certifiantes couvrent toutes les compétences du référentiel`
          : noCertifying,
      toConfirm: 'Vous détenez l’habilitation ou la convention de partenariat du certificateur.',
      actions: ['Relier chaque compétence de la certification à un module du programme', 'Ranger l’habilitation du certificateur dans les documents'],
      href: '/dashboard/certifications',
    },
    8: {
      ...share(enrollments, (e) => !!e.positioning_done, 'positionnements réalisés', noEnrollment),
      actions: ['Faire le positionnement de chaque stagiaire et l’enregistrer sur son inscription'],
      href: '/dashboard/inscriptions',
    },
    9: {
      ...share(
        enrollments,
        (e) => !!(e.convocation_sent && e.welcome_booklet_sent && e.rules_acknowledged),
        'dossiers complets (convocation, livret, règlement)',
        noEnrollment,
      ),
      actions: ['Envoyer la convocation, le livret d’accueil et le règlement intérieur, et le noter sur l’inscription'],
      href: '/dashboard/inscriptions',
    },
    10: {
      score: input.adaptationsNeeded > 0 ? pct(input.adaptationsDone, input.adaptationsNeeded) : input.analysedEnrollments.size > 0 ? 100 : null,
      evidence:
        input.adaptationsNeeded > 0
          ? `${input.adaptationsDone}/${input.adaptationsNeeded} demandes d’aménagement suivies d’une adaptation`
          : input.analysedEnrollments.size > 0
            ? 'Aucun aménagement demandé dans les analyses des besoins'
            : 'Aucune analyse des besoins : impossible de savoir si des adaptations sont nécessaires',
      actions: ['Enregistrer l’adaptation mise en place sur chaque inscription concernée'],
      href: '/dashboard/inscriptions',
    },
    11: {
      score: input.finishedEnrollments > 0 ? pct(input.assessedEnrollments, input.finishedEnrollments) : null,
      evidence:
        input.finishedEnrollments > 0
          ? `${input.assessedEnrollments}/${input.finishedEnrollments} parcours terminés avec une évaluation des acquis`
          : 'Aucun parcours terminé à ce jour',
      actions: ['Créer une évaluation des acquis pour chaque session et la faire remplir avant la fin'],
      href: '/dashboard/evaluations',
    },
    12: {
      applicable: engagementApplies,
      score: average(engagement),
      evidence: engagementApplies
        ? `${started.filter((e) => input.attendedEnrollments.has(e.id)).length}/${started.length} parcours commencés avec un émargement, ${input.absencesHandled}/${input.absencesCount} absences traitées, ${dropouts.length} abandon${dropouts.length > 1 ? 's' : ''}`
        : 'Aucune formation active de plus de 2 jours',
      toConfirm: 'Une procédure de prévention et de traitement des violences, du harcèlement et des discriminations est connue des apprenants, avec un référent.',
      actions: ['Traiter les absences et noter la cause des abandons', 'Rédiger la procédure violences et harcèlement et nommer un référent'],
      href: '/dashboard/absences',
    },
    13: {
      applicable: hasAlternance,
      score: apprenticeships.total > 0 ? pct(apprenticeships.followed + apprenticeships.planned, apprenticeships.total * 2) : null,
      evidence: !hasAlternance
        ? 'Aucune formation ni aucun bénéficiaire en alternance'
        : apprenticeships.total > 0
          ? `${apprenticeships.followed}/${apprenticeships.total} apprentis avec un livret commencé et un compte rendu de visite, ${apprenticeships.planned}/${apprenticeships.total} avec un calendrier de l’alternance`
          : 'Aucun parcours d’apprenti commencé à ce jour',
      actions: ['Remplir le livret de chaque apprenti et écrire les comptes rendus de visite', 'Créer le calendrier de l’alternance sur la fiche de chaque session'],
      href: '/dashboard/apprentissage',
    },
    14: {
      applicable: hasCfa,
      score: input.cfa.supportActions > 0 ? 100 : 0,
      evidence: hasCfa ? `${input.cfa.supportActions} action${input.cfa.supportActions > 1 ? 's' : ''} d’accompagnement sur 12 mois` : noCfa,
      toConfirm: 'La procédure en cas de rupture, de violence ou de discrimination est écrite, connue des apprentis et appliquée sans délai.',
      actions: ['Enregistrer vos projets citoyens, sportifs, culturels ou d’aide aux apprentis', 'Écrire la procédure de traitement des ruptures et la ranger dans les documents'],
      href: '/dashboard/accompagnement',
    },
    15: {
      applicable: hasAlternance,
      score: apprenticeships.total > 0 ? pct(apprenticeships.informed, apprenticeships.total) : null,
      evidence: !hasAlternance
        ? 'Aucune formation ni aucun bénéficiaire en apprentissage'
        : apprenticeships.total > 0
          ? `${apprenticeships.informed}/${apprenticeships.total} apprentis ont reçu toutes les informations d’arrivée`
          : 'Aucun parcours d’apprenti commencé à ce jour',
      actions: ['Donner à chaque apprenti ses droits et devoirs, les règles de sécurité et les contacts utiles, et le noter sur son inscription'],
      href: '/dashboard/apprentissage',
    },
    16: {
      score: input.exams.total > 0 ? pct(input.exams.registered, input.exams.total) : null,
      applicable: certifying.length > 0,
      evidence:
        certifying.length === 0
          ? noCertifying
          : input.exams.total > 0
            ? `${input.exams.registered}/${input.exams.total} parcours certifiants terminés avec une inscription à l’examen`
            : 'Aucun parcours certifiant terminé à ce jour',
      toConfirm: 'Vous respectez le règlement du certificateur et gardez les preuves d’inscription et les procès-verbaux.',
      actions: ['Noter l’inscription de chaque candidat à son examen', 'Ranger les preuves d’inscription et le règlement du certificateur dans les documents'],
      href: '/dashboard/examens',
    },
    17: {
      score: input.sessions.total > 0 ? pct(input.sessions.withPlace, input.sessions.total) : null,
      evidence: input.sessions.total > 0 ? `${input.sessions.withPlace}/${input.sessions.total} sessions avec un lieu ou un lien de visioconférence` : 'Aucune session à ce jour',
      toConfirm: 'Les locaux et le matériel sont adaptés : bail, registre d’accessibilité, document unique des risques.',
      actions: ['Indiquer le lieu ou le lien de connexion de chaque session', 'Ranger le bail, le registre d’accessibilité et le document unique dans les documents'],
      href: '/dashboard/lieux',
    },
    18: {
      score: input.sessions.total > 0 ? pct(input.sessions.withTrainer, input.sessions.total) : null,
      evidence: input.sessions.total > 0 ? `${input.sessions.withTrainer}/${input.sessions.total} sessions avec un formateur désigné` : 'Aucune session à ce jour',
      toConfirm: 'Un organigramme ou une liste des fonctions existe, et les échanges d’équipe laissent une trace.',
      actions: ['Désigner un formateur pour chaque session', 'Tenir à jour l’organigramme et les comptes rendus de réunion'],
      href: '/dashboard/planning',
    },
    19: {
      ...share(formations, (f) => input.formationsWithResources.has(f.id), 'formations actives avec au moins une ressource', noFormation),
      toConfirm: input.sessions.remote > 0 ? 'Vous vérifiez que les modules à distance sont réellement suivis (connexions, relances, assistance).' : undefined,
      actions: ['Déposer au moins un support par formation'],
      href: '/dashboard/ressources',
    },
    20: {
      applicable: hasCfa,
      score: pct([input.cfa.councils > 0, input.referents.handicap, input.referents.mobilite].filter(Boolean).length, 3),
      evidence: hasCfa
        ? `Conseil de perfectionnement ${input.cfa.councils > 0 ? 'réuni' : 'non réuni'} sur 12 mois, référent handicap ${input.referents.handicap ? 'désigné' : 'non désigné'}, référent mobilité ${input.referents.mobilite ? 'désigné' : 'non désigné'}`
        : noCfa,
      toConfirm: 'Les référents mènent des actions, et la supervision est renforcée si trop peu d’heures sont assurées par des intervenants permanents.',
      actions: ['Réunir le conseil de perfectionnement avec apprentis, formateurs et entreprises, et écrire son compte rendu', 'Nommer les référents handicap et mobilité dans les paramètres'],
      href: '/dashboard/revues',
    },
    21: {
      ...share(trainers, (t) => input.trainersValidated.has(t.id), 'formateurs avec au moins une compétence validée', 'Aucun formateur actif'),
      actions: ['Valider les compétences de chaque formateur sur sa fiche', 'Ranger les CV et diplômes à jour'],
      href: '/dashboard/formateurs',
    },
    22: input.team
      ? {
          score: input.team.members > 0 ? pct(input.team.trained, input.team.members) : null,
          evidence: `${input.team.trained}/${input.team.members} membres de l’équipe formés sur 24 mois`,
          actions: ['Noter les formations, webinaires et échanges de pratiques de chaque membre de l’équipe'],
          href: '/dashboard/equipe',
        }
      : { score: null, hidden: true, evidence: 'Réservé à l’administrateur et au gestionnaire', actions: [] },
    23: { ...watch(['legale'], 'légale'), toConfirm: 'Vos comptes annuels sont déposés au greffe, si votre structure y est tenue.' },
    24: watch(['metiers'], 'métiers'),
    25: watch(['pedagogique', 'technologique'], 'pédagogique ou technologique'),
    26: {
      score: (input.referents.handicap ? 50 : 0) + (input.disabilityPartners > 0 ? 50 : 0),
      evidence: `Référent handicap ${input.referents.handicap ? 'désigné' : 'non désigné'}, ${input.disabilityPartners} partenaire${input.disabilityPartners > 1 ? 's' : ''} handicap dans votre carnet${
        input.disabilityCount > 0 ? `, ${input.disabilityConsentCount}/${input.disabilityCount} bénéficiaires concernés avec leur accord RGPD` : ''
      }`,
      toConfirm: 'Votre référent tient ses compétences à jour, et toute l’équipe sait à qui s’adresser.',
      actions: ['Désigner un référent handicap dans les paramètres', 'Lister vos partenaires : Agefiph, Cap emploi, MDPH, Ressource Handicap Formation'],
      href: '/dashboard/handicap',
    },
    27: {
      applicable: input.activeSubcontractors > 0 || externalTrainers > 0,
      score: input.activeSubcontractors > 0 ? pct(input.subcontractorsInOrder, input.activeSubcontractors) : null,
      evidence:
        input.activeSubcontractors > 0
          ? `${input.subcontractorsInOrder}/${input.activeSubcontractors} sous-traitants avec charte, contrat en cours et évaluation`
          : externalTrainers > 0
            ? `${externalTrainers} formateur${externalTrainers > 1 ? 's' : ''} externe${externalTrainers > 1 ? 's' : ''}, mais aucun sous-traitant enregistré`
            : 'Aucun sous-traitant ni formateur externe',
      actions: ['Enregistrer chaque sous-traitant avec son contrat, sa charte et son évaluation', 'Mentionner le respect du référentiel dans les contrats'],
      href: '/dashboard/sous-traitants',
    },
    28: {
      score:
        partners.active > 0
          ? 40 + (partners.exchanges > 0 ? 30 : 0) + (partners.designing > 0 ? 30 : 0)
          : hasAlternance ? 0 : null,
      evidence:
        partners.active > 0
          ? `${partners.active} partenaire${partners.active > 1 ? 's' : ''}, dont ${partners.designing} pour la conception des formations, et ${partners.exchanges} échange${partners.exchanges > 1 ? 's' : ''} sur 12 mois`
          : hasAlternance
            ? 'Aucun partenaire enregistré'
            : 'Vos formations prévoient-elles un stage ou une période en entreprise ? Sinon, indiquez « Non concerné »',
      actions: ['Enregistrer vos entreprises partenaires avec leur convention', 'Réunir vos partenaires au moins une fois par an sur le contenu des formations et noter le compte rendu'],
      href: '/dashboard/partenaires',
    },
    29: {
      applicable: hasCfa,
      score: (input.cfa.insertionActions > 0 ? 50 : 0) + (input.cfa.outcomes > 0 ? 50 : 0),
      evidence: hasCfa
        ? `${input.cfa.insertionActions} action${input.cfa.insertionActions > 1 ? 's' : ''} d’insertion et ${input.cfa.outcomes} suivi${input.cfa.outcomes > 1 ? 's' : ''} après la formation sur 12 mois`
        : noCfa,
      actions: ['Enregistrer vos ateliers CV, forums et liens avec France Travail ou les branches', 'Demander aux anciens apprentis leur situation à 3, 6 et 12 mois'],
      href: '/dashboard/insertion',
    },
    30: {
      score: pct(stakeholders.length - notSurveyed.length, stakeholders.length),
      evidence: notSurveyed.length > 0 ? `Pas encore d’enquête auprès des ${notSurveyed.join(' et des ')}` : `Enquêtes en place auprès des ${stakeholders.map((s) => s.label).join(', ')}`,
      toConfirm: 'Vous recueillez aussi l’avis des formateurs et relancez ceux qui ne répondent pas.',
      actions: ['Terminer les sessions passées pour créer leurs enquêtes, puis envoyer les liens', 'Recueillir l’avis des formateurs, en réunion par exemple'],
      href: '/dashboard/evaluations',
    },
    31: {
      score: input.complaintsCount > 0 ? pct(input.complaintsResolvedCount, input.complaintsCount) : null,
      evidence:
        input.complaintsCount > 0
          ? `${input.complaintsResolvedCount}/${input.complaintsCount} réclamations traitées`
          : 'Aucune réclamation enregistrée : décrivez votre procédure pour prouver l’indicateur',
      actions: ['Décrire la procédure de réclamation et la communiquer', 'Traiter les réclamations en attente'],
      href: '/dashboard/reclamations',
    },
    32: {
      score: (input.improvementActionsCount > 0 ? 50 : 0) + (input.recentReviewsCount > 0 ? 50 : 0),
      evidence: `${input.improvementActionsCount} action${input.improvementActionsCount > 1 ? 's' : ''} d’amélioration, ${input.recentReviewsCount} revue${input.recentReviewsCount > 1 ? 's' : ''} qualité sur 12 mois`,
      toConfirm: 'Vous avez écrit une analyse des risques sur la qualité de vos formations.',
      actions: ['Enregistrer les actions tirées des avis et des réclamations', 'Tenir une revue qualité annuelle qui comprend l’analyse des risques'],
      href: '/dashboard/ameliorations',
    },
    33: {
      applicable: hasCfa,
      score: (teaching.answered > 0 ? 40 : 0) + (teaching.shared > 0 ? 30 : 0) + (teaching.acted > 0 ? 30 : 0),
      evidence: hasCfa
        ? `Sur 12 mois, ${teaching.answered} évaluation${teaching.answered > 1 ? 's' : ''} des enseignements avec réponses, ${teaching.shared} partagée${teaching.shared > 1 ? 's' : ''} avec les formateurs, ${teaching.acted} suivie${teaching.acted > 1 ? 's' : ''} d’une action`
        : noCfa,
      actions: ['Envoyer l’évaluation des enseignements aux apprentis', 'Partager les résultats avec les formateurs et noter les décisions', 'En tirer une action d’amélioration, puis mesurer son effet'],
      href: '/dashboard/evaluations?type=evaluation_enseignements',
    },
  }
}

/** Indicateurs que l'organisme peut écarter. Un organisme qui n'intervient qu'en sous-traitance n'est pas concerné par les 1 et 2. */
export const canBeExcluded = (indicator: Pick<Indicator, 'id' | 'scope'>) =>
  indicator.scope !== 'commun' || [1, 2, 12, 27].includes(indicator.id)

export function computeIndicators(input: ScoringInput, assessments: Assessment[] = [], now = new Date()): Indicator[] {
  const auto = autoResults(input)
  const byIndicator = new Map(assessments.map((a) => [a.indicator_number, a]))
  const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())

  return REFERENTIAL.map((reference): Indicator => {
    const result = auto[reference.id]
    const strict = isStrict(reference.id)
    const assessment = byIndicator.get(reference.id) ?? null
    const assessed = (assessment?.status ?? null) as AssessedStatus | null

    let status: IndicatorStatus
    let score = 0
    if (result.hidden) {
      status = 'masque'
    } else if (assessed) {
      status = assessed
      if (assessed !== 'non_applicable') score = ASSESSED_SCORE[assessed]
    } else if (result.applicable === false) {
      status = 'non_applicable'
    } else if (result.score === null) {
      status = 'a_evaluer'
    } else {
      score = result.toConfirm ? Math.min(UNCONFIRMED_CAP, result.score) : result.score
      status = statusOf(score, strict)
    }

    return {
      ...reference,
      status,
      score,
      strict,
      weight: strict ? 2 : 1,
      evidence: result.evidence,
      actions: result.actions,
      toConfirm: result.toConfirm,
      href: result.href,
      source: assessed && !result.hidden ? 'organisme' : 'crm',
      assessment,
      outdated: assessed != null && new Date(assessment!.assessed_at) < yearAgo,
    }
  })
}

/** Indicateurs qui comptent dans le score. */
export const counted = (indicators: Indicator[]) =>
  indicators.filter((i) => i.status !== 'non_applicable' && i.status !== 'masque')

function weightedScore(indicators: Indicator[]): number | null {
  const scored = counted(indicators)
  const totalWeight = scored.reduce((sum, i) => sum + i.weight, 0)
  if (totalWeight === 0) return null
  return Math.round(scored.reduce((sum, i) => sum + i.score * i.weight, 0) / totalWeight)
}

export function groupByCriterion(indicators: Indicator[]): CriterionSummary[] {
  return Object.entries(CRITERION_TITLES)
    .map(([criterion, title]) => {
      const group = indicators.filter((i) => i.criterion === Number(criterion))
      return { criterion: Number(criterion), title, indicators: group, score: weightedScore(group) }
    })
    .filter((group) => group.indicators.length > 0)
}

export const globalScore = (indicators: Indicator[]): number => weightedScore(indicators) ?? 0

/** Une seule non-conformité majeure bloque la certification : le score ne suffit donc pas. */
export function auditVerdict(indicators: Indicator[]): string {
  const scored = counted(indicators)
  if (scored.length > 0 && scored.every((i) => i.status === 'conforme')) return 'Prêt pour l’audit'
  const major = scored.some((i) => i.status === 'non_conforme' || i.status === 'a_evaluer' || (i.strict && i.status !== 'conforme'))
  return major ? 'Pas encore prêt' : 'Prêt, avec des points à compléter'
}

export function topActions(indicators: Indicator[], count = 5): Indicator[] {
  return counted(indicators)
    .filter((i) => i.status !== 'conforme')
    .sort((a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight)
    .slice(0, count)
}

export interface SimulatorStep {
  indicator: Indicator
  gainPoints: number
  cumulative: number
}

/** Indicateurs à porter à 100, par gain décroissant, pour atteindre le score visé. */
export function simulateToTarget(indicators: Indicator[], target: number): SimulatorStep[] {
  const scored = counted(indicators)
  const totalWeight = scored.reduce((sum, i) => sum + i.weight, 0) || 1
  let running = globalScore(indicators)
  if (running >= target) return []

  const steps: SimulatorStep[] = []
  const candidates = scored
    .filter((i) => i.score < 100)
    .map((indicator) => ({ indicator, gain: ((100 - indicator.score) * indicator.weight) / totalWeight }))
    .sort((a, b) => b.gain - a.gain)
  for (const { indicator, gain } of candidates) {
    if (running >= target) break
    running += gain
    steps.push({ indicator, gainPoints: Math.round(gain * 10) / 10, cumulative: Math.min(100, Math.round(running)) })
  }
  return steps
}
