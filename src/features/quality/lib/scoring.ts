/**
 * Qualiopi scoring — maps CRM data to a subset of the 32 RNQ indicators,
 * with a conformity verdict per indicator and per-criterion aggregates.
 *
 * Pure functions, no hooks — reusable from the page, the PDF export, and tests.
 */

import type { Enums, Tables } from '@/types/supabase'

export type IndicatorStatus = 'conforme' | 'partiel' | 'non_conforme'

export interface Indicator {
  id: number
  criterion: number
  title: string
  status: IndicatorStatus
  score: number // 0..100
  evidence: string
  details: string
  weight: number
  actions: string[] // what to do to lift the score
}

export interface CriterionSummary {
  criterion: number
  title: string
  indicators: Indicator[]
  score: number
}

export const CRITERION_TITLES: Record<number, string> = {
  1: 'Information du public',
  2: 'Identification des objectifs et adaptation',
  3: 'Accueil, accompagnement, suivi et évaluation',
  4: 'Moyens et ressources mobilisés',
  5: 'Qualification et développement des connaissances',
  6: 'Inscription dans l\'environnement professionnel',
  7: 'Recueil et traitement des appréciations',
}

const pct = (n: number, total: number): number => (total > 0 ? Math.round((n / total) * 100) : 0)

export function statusOf(score: number): IndicatorStatus {
  if (score >= 80) return 'conforme'
  if (score >= 40) return 'partiel'
  return 'non_conforme'
}

export interface ScoringInput {
  formations: Pick<Tables<'formations'>, 'id' | 'objectives' | 'satisfaction_rate' | 'prerequisites' | 'target_audience' | 'duration_hours'>[]
  trainers: Pick<Tables<'trainers'>, 'id' | 'specialties' | 'certifications'>[]
  enrollments: Pick<
    Tables<'enrollments'>,
    'id' | 'positioning_done' | 'convocation_sent' | 'welcome_booklet_sent' | 'rules_acknowledged'
  >[]
  evaluations: Pick<Tables<'evaluations'>, 'id' | 'eval_type' | 'is_active'>[]
  attendancesCount: number
  enrollmentsWithAttendance: number
  disabilityConsentCount: number
  disabilityCount: number
  complaintsResolvedCount: number
  complaintsCount: number
  improvementActionsCount: number
  /** Watch entries of the last 12 months, by category. */
  recentWatch: Record<Enums<'watch_category'>, number>
  activeSubcontractors: number
  subcontractorsInOrder: number
  /** Enrollments whose needs analysis asks for an adaptation, and those that got one. */
  adaptationsNeeded: number
  adaptationsDone: number
  /** Formations leading to a certification, and those whose programme covers all its skills. */
  certifyingFormations: number
  alignedFormations: number
  activeFormations: number
  formationsWithResources: number
  /** Finished enrollments, and those with an answered formative or final quiz. */
  finishedEnrollments: number
  assessedEnrollments: number
  /** Null when the reader may not see the whole team's trainings. */
  team: { members: number; trained: number } | null
}

export function computeIndicators(input: ScoringInput): Indicator[] {
  const totalFormations = input.formations.length
  const formationsWithObjectives = input.formations.filter((f) => (f.objectives?.length ?? 0) > 0 && !!f.target_audience && f.duration_hours != null).length
  const formationsWithResults = input.formations.filter((f) => f.satisfaction_rate != null).length

  const totalTrainers = input.trainers.length
  const trainersWithCompetencies = input.trainers.filter((t) => (t.specialties?.length ?? 0) > 0).length

  const totalEnrollments = input.enrollments.length
  const enrollmentsWithPositioning = input.enrollments.filter((e) => e.positioning_done).length
  const enrollmentsWithDocs = input.enrollments.filter(
    (e) => e.convocation_sent && e.welcome_booklet_sent && e.rules_acknowledged,
  ).length

  const totalEvaluations = input.evaluations.length
  const activeSatisfactionEvals = input.evaluations.filter(
    (e) => (e.eval_type === 'satisfaction_chaud' || e.eval_type === 'satisfaction_froid') && e.is_active !== false,
  ).length

  const attendanceCoverage = pct(input.enrollmentsWithAttendance, totalEnrollments)
  const disabilityCompliance = input.disabilityCount > 0 ? pct(input.disabilityConsentCount, input.disabilityCount) : 100
  const complaintsClosureRate = input.complaintsCount > 0 ? pct(input.complaintsResolvedCount, input.complaintsCount) : 100

  const list: Indicator[] = [
    {
      id: 1,
      criterion: 1,
      title: 'Conditions d\'information du public',
      score: pct(formationsWithObjectives, totalFormations),
      status: 'partiel',
      evidence: `${formationsWithObjectives}/${totalFormations} formations complètes (objectifs, public, durée)`,
      details: 'Objectifs opérationnels, prérequis, public visé, durée, modalités, tarifs publiés sur le site ou catalogue.',
      weight: 2,
      actions: [
        'Compléter les objectifs opérationnels sur chaque fiche formation',
        'Renseigner le public cible et les prérequis',
        'Publier les tarifs et la durée (heures + jours)',
      ],
    },
    {
      id: 2,
      criterion: 1,
      title: 'Indicateurs de résultats',
      score: pct(formationsWithResults, totalFormations),
      status: 'partiel',
      evidence: `${formationsWithResults}/${totalFormations} formations avec taux de satisfaction`,
      details: 'Taux de satisfaction, de réussite, d\'insertion publiés et mis à jour.',
      weight: 2,
      actions: [
        'Lancer les évaluations de satisfaction et consolider les taux',
        'Publier les taux de réussite par formation',
      ],
    },
    {
      id: 6,
      criterion: 2,
      title: 'Conception des formations',
      score: totalFormations > 0 ? 100 : 0,
      status: 'partiel',
      evidence: `${totalFormations} formations avec programme`,
      details: 'Scénario pédagogique, méthodes mobilisées, assemblage cohérent.',
      weight: 1,
      actions: ['Créer au moins une formation avec programme et méthodes'],
    },
    {
      id: 7,
      criterion: 2,
      title: 'Adéquation aux exigences de la certification',
      score: input.certifyingFormations > 0 ? pct(input.alignedFormations, input.certifyingFormations) : 100,
      status: 'partiel',
      evidence:
        input.certifyingFormations > 0
          ? `${input.alignedFormations}/${input.certifyingFormations} formations certifiantes couvrent tout leur référentiel`
          : 'Aucune formation certifiante déclarée',
      details: 'Chaque compétence du référentiel RNCP ou RS est enseignée par au moins un module du programme.',
      weight: 2,
      actions: ['Relier chaque compétence de la certification à un module sur la fiche formation'],
    },
    {
      id: 8,
      criterion: 3,
      title: 'Positionnement des bénéficiaires',
      score: pct(enrollmentsWithPositioning, totalEnrollments),
      status: 'partiel',
      evidence: `${enrollmentsWithPositioning}/${totalEnrollments} positionnements réalisés`,
      details: 'Évaluation des acquis à l\'entrée en formation, adaptation du parcours.',
      weight: 2,
      actions: [
        'Marquer les positionnements réalisés sur les inscriptions',
        'Enregistrer le résultat du positionnement dans la fiche inscription',
      ],
    },
    {
      id: 9,
      criterion: 3,
      title: 'Documents remis aux bénéficiaires',
      score: pct(enrollmentsWithDocs, totalEnrollments),
      status: 'partiel',
      evidence: `${enrollmentsWithDocs}/${totalEnrollments} dossiers complets (convocation + livret + règlement)`,
      details: 'Convocation, livret d\'accueil, règlement intérieur transmis avant l\'entrée.',
      weight: 2,
      actions: [
        'Envoyer la convocation 7 jours avant la session',
        'Marquer le livret d\'accueil et le règlement comme remis dans chaque inscription',
      ],
    },
    {
      id: 10,
      criterion: 3,
      title: 'Adaptation et suivi des parcours',
      score: input.adaptationsNeeded > 0 ? pct(input.adaptationsDone, input.adaptationsNeeded) : 100,
      status: 'partiel',
      evidence:
        input.adaptationsNeeded > 0
          ? `${input.adaptationsDone}/${input.adaptationsNeeded} demandes d'aménagement suivies d'une adaptation en place`
          : 'Aucun aménagement demandé dans les analyses des besoins',
      details: 'Contenus, rythme, supports et accompagnement adaptés à chaque bénéficiaire.',
      weight: 1,
      actions: ['Enregistrer l\'adaptation mise en place dans chaque inscription concernée'],
    },
    {
      id: 11,
      criterion: 3,
      title: 'Évaluation de l\'atteinte des objectifs',
      score: input.finishedEnrollments > 0 ? pct(input.assessedEnrollments, input.finishedEnrollments) : 100,
      status: 'partiel',
      evidence:
        input.finishedEnrollments > 0
          ? `${input.assessedEnrollments}/${input.finishedEnrollments} parcours terminés avec une évaluation des acquis`
          : 'Aucun parcours terminé à ce jour',
      details: 'Acquis évalués pendant ou à la fin de la formation, par quiz ou mise en situation.',
      weight: 2,
      actions: ['Créer une évaluation sommative pour chaque session et la faire remplir avant la fin'],
    },
    {
      id: 12,
      criterion: 4,
      title: 'Émargement et assiduité',
      score: attendanceCoverage,
      status: 'partiel',
      evidence: `${input.enrollmentsWithAttendance}/${totalEnrollments} inscriptions avec au moins un émargement`,
      details: 'Feuilles de présence signées (manuscrit ou e-signature), suivi des absences.',
      weight: 3,
      actions: [
        'Générer les feuilles d\'émargement pour chaque session',
        'Faire signer les stagiaires et le formateur à chaque demi-journée',
      ],
    },
    {
      id: 19,
      criterion: 4,
      title: 'Ressources pédagogiques',
      score: pct(input.formationsWithResources, input.activeFormations),
      status: 'partiel',
      evidence: `${input.formationsWithResources}/${input.activeFormations} formations actives avec au moins une ressource`,
      details: 'Supports, exercices ou liens mis à disposition des formateurs et des apprenants.',
      weight: 1,
      actions: ['Déposer au moins un support par formation dans les ressources pédagogiques'],
    },
    {
      id: 21,
      criterion: 5,
      title: 'Compétences des formateurs',
      score: pct(trainersWithCompetencies, totalTrainers),
      status: 'partiel',
      evidence: `${trainersWithCompetencies}/${totalTrainers} formateurs avec compétences renseignées`,
      details: 'CV, diplômes, expériences, maintien et actualisation des compétences.',
      weight: 2,
      actions: [
        'Renseigner les spécialités et qualifications sur chaque fiche formateur',
        'Archiver les CV et certifications dans la GED',
      ],
    },
    ...(input.team
      ? [
          {
            id: 22,
            criterion: 5,
            title: 'Développement des compétences de l\'équipe',
            score: pct(input.team.trained, input.team.members),
            status: 'partiel',
            evidence: `${input.team.trained}/${input.team.members} membres de l'équipe formés sur 24 mois`,
            details: 'Formations suivies, entretiens professionnels, échanges de pratiques.',
            weight: 1,
            actions: ['Noter les formations, webinaires et échanges de pratiques de chaque membre de l\'équipe'],
          } satisfies Indicator,
        ]
      : []),
    ...[
      { id: 23, title: 'Veille légale et réglementaire', count: input.recentWatch.legale, topic: 'légale' },
      { id: 24, title: 'Veille sur les métiers et compétences', count: input.recentWatch.metiers, topic: 'métiers' },
      {
        id: 25,
        title: 'Veille pédagogique et technologique',
        count: input.recentWatch.pedagogique + input.recentWatch.technologique,
        topic: 'pédagogique ou technologique',
      },
    ].map(({ id, title, count, topic }): Indicator => ({
      id,
      criterion: 6,
      title,
      score: count > 0 ? 100 : 0,
      status: 'partiel',
      evidence: `${count} note${count > 1 ? 's' : ''} de veille sur 12 mois`,
      details: 'Veille tenue à jour et exploitée dans les formations.',
      weight: 1,
      actions: [`Ajouter une note de veille ${topic} et ce qu'elle change pour vous`],
    })),
    {
      id: 26,
      criterion: 6,
      title: 'Accessibilité handicap',
      score: disabilityCompliance,
      status: 'partiel',
      evidence:
        input.disabilityCount > 0
          ? `${input.disabilityConsentCount}/${input.disabilityCount} bénéficiaires PSH avec consentement RGPD`
          : 'Aucune donnée handicap collectée à ce jour',
      details: 'Référent handicap nommé, aménagements proposés, partenariats réseaux.',
      weight: 2,
      actions: [
        'Nommer un référent handicap dans les paramètres',
        'Recueillir le consentement RGPD lors du renseignement du handicap',
      ],
    },
    {
      id: 27,
      criterion: 6,
      title: 'Sous-traitance',
      score: input.activeSubcontractors > 0 ? pct(input.subcontractorsInOrder, input.activeSubcontractors) : 100,
      status: 'partiel',
      evidence:
        input.activeSubcontractors > 0
          ? `${input.subcontractorsInOrder}/${input.activeSubcontractors} sous-traitants avec charte, contrat en cours et évaluation`
          : 'Aucun sous-traitant enregistré',
      details: 'Le donneur d\'ordre s\'assure que ses sous-traitants respectent le référentiel.',
      weight: 1,
      actions: ['Faire signer la charte qualité, tenir le contrat à jour et évaluer chaque sous-traitant'],
    },
    {
      id: 30,
      criterion: 7,
      title: 'Mesure de satisfaction',
      score: pct(activeSatisfactionEvals, totalEvaluations),
      status: 'partiel',
      evidence: `${activeSatisfactionEvals}/${totalEvaluations} enquêtes de satisfaction actives`,
      details: 'Enquêtes à chaud et à froid, analyse et exploitation des résultats.',
      weight: 2,
      actions: [
        'Créer une enquête de satisfaction à chaud et à froid',
        'Déployer l\'enquête aux bénéficiaires ayant terminé',
      ],
    },
    {
      id: 31,
      criterion: 7,
      title: 'Traitement des réclamations',
      score: complaintsClosureRate,
      status: 'partiel',
      evidence:
        input.complaintsCount > 0
          ? `${input.complaintsResolvedCount}/${input.complaintsCount} réclamations traitées`
          : 'Aucune réclamation enregistrée',
      details: 'Recueil, traitement, mesures correctives, boucle de retour.',
      weight: 1,
      actions: [
        'Configurer la procédure de recueil des réclamations',
        'Marquer chaque réclamation comme traitée et conserver la trace',
      ],
    },
    {
      id: 32,
      criterion: 7,
      title: 'Amélioration continue',
      score: input.improvementActionsCount > 0 ? Math.min(100, input.improvementActionsCount * 20) : 0,
      status: 'partiel',
      evidence: `${input.improvementActionsCount} action(s) d'amélioration enregistrée(s)`,
      details: 'Plan d\'actions correctives, audits internes, revue qualité annuelle.',
      weight: 1,
      actions: [
        'Enregistrer au moins 5 actions d\'amélioration sur l\'année',
        'Planifier une revue qualité annuelle',
      ],
    },
  ]

  return list.map((i) => ({ ...i, status: statusOf(i.score) }))
}

export function groupByCriterion(indicators: Indicator[]): CriterionSummary[] {
  const groups = new Map<number, Indicator[]>()
  for (const ind of indicators) {
    const arr = groups.get(ind.criterion) ?? []
    arr.push(ind)
    groups.set(ind.criterion, arr)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a - b)
    .map(([criterion, inds]) => {
      const totalWeight = inds.reduce((s, i) => s + i.weight, 0)
      const weightedSum = inds.reduce((s, i) => s + i.score * i.weight, 0)
      return {
        criterion,
        title: CRITERION_TITLES[criterion] ?? `Critère ${criterion}`,
        indicators: inds,
        score: totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0,
      }
    })
}

export function globalScore(indicators: Indicator[]): number {
  const totalWeight = indicators.reduce((s, i) => s + i.weight, 0)
  if (totalWeight === 0) return 0
  const weightedSum = indicators.reduce((s, i) => s + i.score * i.weight, 0)
  return Math.round(weightedSum / totalWeight)
}

/**
 * Simulator: which indicators (sorted by impact) to lift to the target score,
 * assuming each raise brings its score to 100.
 */
export interface SimulatorStep {
  indicator: Indicator
  gainPoints: number
  cumulative: number
}

export function simulateToTarget(indicators: Indicator[], target: number): SimulatorStep[] {
  const totalWeight = indicators.reduce((s, i) => s + i.weight, 0) || 1
  const current = globalScore(indicators)
  if (current >= target) return []

  const sorted = [...indicators]
    .filter((i) => i.score < 100)
    .map((ind) => ({
      ind,
      // How many global points we'd gain by lifting this indicator to 100
      gain: ((100 - ind.score) * ind.weight) / totalWeight,
    }))
    .sort((a, b) => b.gain - a.gain)

  const steps: SimulatorStep[] = []
  let running = current
  for (const { ind, gain } of sorted) {
    if (running >= target) break
    running += gain
    steps.push({
      indicator: ind,
      gainPoints: Math.round(gain * 10) / 10,
      cumulative: Math.round(running),
    })
  }
  return steps
}
