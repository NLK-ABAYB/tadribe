import { describe, it, expect } from 'vitest'
import {
  auditVerdict,
  canBeExcluded,
  computeIndicators,
  counted,
  globalScore,
  groupByCriterion,
  simulateToTarget,
  statusOf,
  topActions,
  type Assessment,
  type ScoringInput,
} from './scoring'
import { isStrict, REFERENTIAL } from './referential'

const none = { total: 0, used: 0 }

function input(overrides: Partial<ScoringInput> = {}): ScoringInput {
  return {
    formations: [],
    trainers: [],
    enrollments: [],
    evaluations: [],
    analysedEnrollments: new Set(),
    attendedEnrollments: new Set(),
    absencesCount: 0,
    absencesHandled: 0,
    adaptationsNeeded: 0,
    adaptationsDone: 0,
    certifyingFormations: 0,
    alignedFormations: 0,
    formationsWithResources: new Set(),
    finishedEnrollments: 0,
    assessedEnrollments: 0,
    sessions: { total: 0, withPlace: 0, withTrainer: 0, remote: 0 },
    apprenticesCount: 0,
    apprenticeships: { total: 0, followed: 0, planned: 0, informed: 0 },
    exams: { total: 0, registered: 0 },
    cfa: { councils: 0, supportActions: 0, insertionActions: 0, outcomes: 0 },
    partners: { active: 0, designing: 0, exchanges: 0 },
    teaching: { answered: 0, shared: 0, acted: 0 },
    trainersValidated: new Set(),
    referents: { handicap: false, mobilite: false },
    disabilityPartners: 0,
    disabilityCount: 0,
    disabilityConsentCount: 0,
    hasFunding: false,
    complaintsCount: 0,
    complaintsResolvedCount: 0,
    improvementActionsCount: 0,
    recentReviewsCount: 0,
    recentWatch: { legale: none, metiers: none, pedagogique: none, technologique: none },
    activeSubcontractors: 0,
    subcontractorsInOrder: 0,
    team: { members: 0, trained: 0 },
    ...overrides,
  }
}

const formation = (overrides: Partial<ScoringInput['formations'][number]> = {}): ScoringInput['formations'][number] => ({
  id: 'f1',
  is_active: true,
  category: 'af',
  certification_id: null,
  objectives: ['Comprendre X'],
  prerequisites: 'Aucun',
  duration_hours: 21,
  duration_days: 3,
  modality: 'presentiel',
  access_delay: '15 jours',
  price_ht: 900,
  teaching_methods: 'Ateliers',
  assessment_methods: 'Quiz',
  accessibility: 'Locaux accessibles',
  program_content: [{ title: 'Module 1' }],
  satisfaction_rate: null,
  success_rate: null,
  completion_rate: null,
  insertion_rate: null,
  ...overrides,
})

const enrollment = (id: string, overrides: Partial<ScoringInput['enrollments'][number]> = {}): ScoringInput['enrollments'][number] => ({
  id,
  status: 'termine',
  company_id: null,
  positioning_done: true,
  convocation_sent: true,
  welcome_booklet_sent: true,
  rules_acknowledged: true,
  dropout_reason: null,
  ...overrides,
})

const NOW = new Date(2026, 11, 31)
const assess = (indicator_number: number, status: string | null, assessed_at = '2026-12-01'): Assessment => ({
  indicator_number,
  status,
  evidence: 'Classeur qualité',
  assessed_at,
})
const get = (id: number, overrides: Partial<ScoringInput> = {}, assessments: Assessment[] = []) =>
  computeIndicators(input(overrides), assessments, NOW).find((i) => i.id === id)!

describe('référentiel', () => {
  it('contient les 33 indicateurs, dans l’ordre, sur 7 critères', () => {
    expect(REFERENTIAL.map((r) => r.id)).toEqual(Array.from({ length: 33 }, (_, i) => i + 1))
    expect(new Set(REFERENTIAL.map((r) => r.criterion)).size).toBe(7)
  })

  it('distingue les indicateurs sans non-conformité mineure possible', () => {
    expect(isStrict(4)).toBe(true)
    expect(isStrict(12)).toBe(false)
    expect(REFERENTIAL.filter((r) => isStrict(r.id))).toHaveLength(17)
  })
})

describe('computeIndicators', () => {
  it('ne déclare aucun indicateur conforme quand le CRM est vide', () => {
    const indicators = computeIndicators(input(), [], NOW)
    expect(indicators).toHaveLength(33)
    expect(indicators.filter((i) => i.status === 'conforme')).toEqual([])
    expect(globalScore(indicators)).toBe(0)
  })

  it('demande 100 % aux indicateurs où un respect partiel est une non-conformité majeure', () => {
    expect(statusOf(90)).toBe('conforme')
    expect(statusOf(90, true)).toBe('partiel')
    const enrollments = [enrollment('a'), enrollment('b'), enrollment('c'), enrollment('d'), enrollment('e')]
    const analysedEnrollments = new Set(['a', 'b', 'c', 'd'])
    expect(get(4, { enrollments, analysedEnrollments })).toMatchObject({ score: 80, status: 'partiel' })
    expect(get(4, { enrollments, analysedEnrollments: new Set(['a', 'b', 'c', 'd', 'e']) }).status).toBe('conforme')
  })

  it('réserve les indicateurs apprentissage et certification aux organismes concernés', () => {
    const plain = { formations: [formation()] }
    for (const id of [3, 7, 13, 14, 15, 16, 20, 29, 33]) expect(get(id, plain).status).toBe('non_applicable')
    const cfa = { formations: [formation({ category: 'cfa' })] }
    for (const id of [13, 15]) expect(get(id, cfa).status).toBe('a_evaluer')
    for (const id of [14, 20, 28, 29, 33]) expect(get(id, cfa).status).toBe('non_conforme')
    expect(get(16, { formations: [formation({ certification_id: 'c1' })] }).status).toBe('a_evaluer')
  })

  it('suit les partenaires et l’évaluation des enseignements', () => {
    expect(get(28).status).toBe('a_evaluer')
    expect(get(28, { partners: { active: 2, designing: 0, exchanges: 1 } })).toMatchObject({ score: 70, status: 'partiel' })
    expect(get(28, { partners: { active: 2, designing: 1, exchanges: 1 } }).status).toBe('conforme')
    const formations = [formation({ category: 'cfa' })]
    expect(get(33, { formations, teaching: { answered: 1, shared: 0, acted: 0 } }).status).toBe('partiel')
    expect(get(33, { formations, teaching: { answered: 1, shared: 1, acted: 1 } }).status).toBe('conforme')
  })

  it('cite les informations absentes des fiches formation', () => {
    expect(get(1, { formations: [formation()] }).status).toBe('conforme')
    const incomplete = get(1, { formations: [formation({ access_delay: null })] })
    expect(incomplete.status).toBe('partiel')
    expect(incomplete.evidence).toContain('délai d’accès')
  })

  it('reste partiel tant que la part invisible pour le CRM n’est pas confirmée', () => {
    const overrides = { referents: { handicap: true, mobilite: false }, disabilityPartners: 2 }
    expect(get(26, { ...overrides, disabilityPartners: 0 })).toMatchObject({ score: 50 })
    expect(get(26, overrides)).toMatchObject({ status: 'partiel', score: 60 })
    expect(get(26, overrides, [assess(26, 'conforme')])).toMatchObject({ status: 'conforme', score: 100, source: 'organisme' })
  })

  it('n’applique l’indicateur 12 qu’aux formations de plus de 2 jours', () => {
    expect(get(12, { formations: [formation({ duration_days: 2, duration_hours: 14 })] }).status).toBe('non_applicable')
    expect(get(12, { formations: [formation({ duration_days: null, duration_hours: 21 })] }).status).toBe('a_evaluer')
  })

  it('attend une veille exploitée, pas seulement collectée', () => {
    const legale = { ...none, total: 2 }
    const recentWatch = { legale, metiers: legale, pedagogique: none, technologique: { total: 1, used: 1 } }
    expect(get(24, { recentWatch }).status).toBe('partiel')
    expect(get(25, { recentWatch }).status).toBe('conforme')
  })

  it('signale un formateur externe sans contrat de sous-traitance enregistré', () => {
    expect(get(27).status).toBe('non_applicable')
    expect(get(27, { trainers: [{ id: 't', is_active: true, is_internal: false }] }).status).toBe('a_evaluer')
    expect(get(27, { activeSubcontractors: 4, subcontractorsInOrder: 1 }).score).toBe(25)
  })

  it('attend une enquête par partie prenante', () => {
    const evaluations: ScoringInput['evaluations'] = [{ id: 'e', eval_type: 'satisfaction_chaud', is_active: true }]
    const indicator = get(30, { evaluations, hasFunding: true, enrollments: [enrollment('a', { company_id: 'c' })] })
    expect(indicator.score).toBe(33)
    expect(indicator.evidence).toContain('entreprises et des financeurs')
  })

  it('cache l’indicateur 22 à qui ne voit pas toute l’équipe, sans fausser le score', () => {
    const indicators = computeIndicators(input({ team: null }), [], NOW)
    expect(indicators.find((i) => i.id === 22)?.status).toBe('masque')
    expect(counted(indicators).some((i) => i.id === 22)).toBe(false)
  })

  it('revient au calcul automatique quand l’évaluation est retirée, et signale celles de plus d’un an', () => {
    expect(get(28, {}, [assess(28, null)])).toMatchObject({ status: 'a_evaluer', source: 'crm', outdated: false })
    expect(get(28, {}, [assess(28, 'conforme', '2025-06-01')]).outdated).toBe(true)
    expect(get(28, {}, [assess(28, 'conforme')]).outdated).toBe(false)
  })

  it('ne laisse pas écarter un indicateur commun', () => {
    expect(canBeExcluded(REFERENTIAL[3])).toBe(false)
    expect(canBeExcluded(REFERENTIAL[27])).toBe(true)
  })
})

describe('score, verdict et simulateur', () => {
  const allConform = () =>
    computeIndicators(input(), REFERENTIAL.map((r) => assess(r.id, 'conforme')), NOW)

  it('exclut les indicateurs non concernés du score', () => {
    const assessments = REFERENTIAL.map((r) => assess(r.id, r.scope === 'cfa' ? 'non_applicable' : 'conforme'))
    const indicators = computeIndicators(input(), assessments, NOW)
    expect(globalScore(indicators)).toBe(100)
    expect(counted(indicators)).toHaveLength(28)
  })

  it('ne dit prêt que si aucune non-conformité majeure ne reste', () => {
    expect(auditVerdict(allConform())).toBe('Prêt pour l’audit')
    const replace = (id: number, status: string) =>
      computeIndicators(input(), REFERENTIAL.map((r) => assess(r.id, r.id === id ? status : 'conforme')), NOW)
    expect(auditVerdict(replace(12, 'partiel'))).toBe('Prêt, avec des points à compléter')
    expect(auditVerdict(replace(4, 'partiel'))).toBe('Pas encore prêt')
    expect(auditVerdict(replace(12, 'non_conforme'))).toBe('Pas encore prêt')
  })

  it('regroupe par critère, sans score pour un critère non concerné', () => {
    const groups = groupByCriterion(computeIndicators(input(), [], NOW))
    expect(groups.map((g) => g.criterion)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(groups.flatMap((g) => g.indicators)).toHaveLength(33)
  })

  it('propose les gains les plus forts d’abord et s’arrête à l’objectif', () => {
    const indicators = computeIndicators(input(), [], NOW)
    const steps = simulateToTarget(indicators, 50)
    steps.slice(1).forEach((step, i) => expect(steps[i].gainPoints).toBeGreaterThanOrEqual(step.gainPoints))
    expect(steps.at(-1)!.cumulative).toBeGreaterThanOrEqual(50)
    expect(simulateToTarget(allConform(), 95)).toEqual([])
    expect(topActions(indicators).every((i) => i.strict)).toBe(true)
  })
})

describe('apprenticeship indicators', () => {
  it('score 13 and 15 from the follow-up of each apprentice', () => {
    const followed = input({ apprenticesCount: 2, apprenticeships: { total: 2, followed: 2, planned: 1, informed: 1 } })
    const byId = new Map(computeIndicators(followed).map((i) => [i.id, i]))
    expect(byId.get(13)).toMatchObject({ score: 75, status: 'partiel' })
    expect(byId.get(15)).toMatchObject({ score: 50 })
    const none = computeIndicators(input({ apprenticesCount: 1 }))
    expect(none.find((i) => i.id === 13)?.status).toBe('a_evaluer')
  })
})

describe('CFA evidence', () => {
  const cfa = [formation({ category: 'cfa' })]
  const score = (overrides: Partial<ScoringInput>, id: number) =>
    computeIndicators(input({ formations: cfa, ...overrides })).find((i) => i.id === id)

  it('scores 14, 20 and 29 from what was recorded', () => {
    const done = {
      cfa: { councils: 1, supportActions: 2, insertionActions: 1, outcomes: 1 },
      referents: { handicap: true, mobilite: true },
    }
    expect(score({}, 14)?.score).toBe(0)
    expect(score(done, 14)).toMatchObject({ score: 60, status: 'partiel' })
    expect(score(done, 20)?.score).toBe(60)
    expect(score(done, 29)).toMatchObject({ score: 100, status: 'conforme' })
  })
})
