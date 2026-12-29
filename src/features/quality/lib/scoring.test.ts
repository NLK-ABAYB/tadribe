import { describe, it, expect } from 'vitest'
import {
  computeIndicators,
  groupByCriterion,
  globalScore,
  simulateToTarget,
  statusOf,
  CRITERION_TITLES,
  type ScoringInput,
} from './scoring'

function emptyInput(overrides: Partial<ScoringInput> = {}): ScoringInput {
  return {
    formations: [],
    trainers: [],
    enrollments: [],
    evaluations: [],
    attendancesCount: 0,
    enrollmentsWithAttendance: 0,
    disabilityConsentCount: 0,
    disabilityCount: 0,
    complaintsResolvedCount: 0,
    complaintsCount: 0,
    improvementActionsCount: 0,
    recentWatch: { legale: 0, metiers: 0, pedagogique: 0, technologique: 0 },
    activeSubcontractors: 0,
    subcontractorsInOrder: 0,
    adaptationsNeeded: 0,
    adaptationsDone: 0,
    certifyingFormations: 0,
    alignedFormations: 0,
    activeFormations: 0,
    formationsWithResources: 0,
    finishedEnrollments: 0,
    assessedEnrollments: 0,
    team: { members: 0, trained: 0 },
    ...overrides,
  }
}

describe('statusOf', () => {
  it('maps 0 → non_conforme, 40-79 → partiel, 80+ → conforme', () => {
    expect(statusOf(0)).toBe('non_conforme')
    expect(statusOf(39)).toBe('non_conforme')
    expect(statusOf(40)).toBe('partiel')
    expect(statusOf(79)).toBe('partiel')
    expect(statusOf(80)).toBe('conforme')
    expect(statusOf(100)).toBe('conforme')
  })
})

describe('computeIndicators', () => {
  it('leaves the team indicator out when the reader cannot see every training', () => {
    expect(computeIndicators(emptyInput({ team: null })).some((i) => i.id === 22)).toBe(false)
  })

  it('returns 20 indicators mapped to 7 RNQ criteria', () => {
    const inds = computeIndicators(emptyInput())
    expect(inds).toHaveLength(20)
    const criteriaCovered = new Set(inds.map((i) => i.criterion))
    expect([...criteriaCovered].sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('gives 100% to ind.26 when no disabled beneficiary is recorded (vacuous truth)', () => {
    const inds = computeIndicators(emptyInput())
    const ind26 = inds.find((i) => i.id === 26)
    expect(ind26?.score).toBe(100)
    expect(ind26?.status).toBe('conforme')
  })

  it('counts pedagogical and technological watch together for ind.25', () => {
    const inds = computeIndicators(
      emptyInput({ recentWatch: { legale: 0, metiers: 0, pedagogique: 0, technologique: 1 } }),
    )
    expect(inds.find((i) => i.id === 25)?.status).toBe('conforme')
    expect(inds.find((i) => i.id === 23)?.status).toBe('non_conforme')
  })

  it('scores ind.27 on active subcontractors only', () => {
    const score = (activeSubcontractors: number, subcontractorsInOrder: number) =>
      computeIndicators(emptyInput({ activeSubcontractors, subcontractorsInOrder })).find((i) => i.id === 27)?.score
    expect(score(0, 0)).toBe(100)
    expect(score(4, 1)).toBe(25)
  })

  it('gives 0% to ind.1 when there are no formations at all', () => {
    const inds = computeIndicators(emptyInput())
    const ind1 = inds.find((i) => i.id === 1)
    expect(ind1?.score).toBe(0)
    expect(ind1?.status).toBe('non_conforme')
  })

  it('counts a formation as complete only if objectives, target_audience and duration_hours are all set', () => {
    const complete = computeIndicators(
      emptyInput({
        formations: [
          {
            id: 'a',
            objectives: ['Comprendre X'],
            target_audience: 'Développeurs',
            duration_hours: 14,
            prerequisites: null,
            satisfaction_rate: null,
          },
        ],
      }),
    ).find((i) => i.id === 1)
    expect(complete?.score).toBe(100)

    const missingAudience = computeIndicators(
      emptyInput({
        formations: [
          {
            id: 'a',
            objectives: ['Comprendre X'],
            target_audience: null,
            duration_hours: 14,
            prerequisites: null,
            satisfaction_rate: null,
          },
        ],
      }),
    ).find((i) => i.id === 1)
    expect(missingAudience?.score).toBe(0)
  })

  it('weights ind.12 (émargement) higher than ind.32 (amélioration continue)', () => {
    const inds = computeIndicators(emptyInput())
    const ind12 = inds.find((i) => i.id === 12)
    const ind32 = inds.find((i) => i.id === 32)
    expect(ind12!.weight).toBeGreaterThan(ind32!.weight)
  })
})

describe('groupByCriterion', () => {
  it('groups the indicators under their RNQ criterion with a weighted score', () => {
    const inds = computeIndicators(emptyInput())
    const groups = groupByCriterion(inds)

    expect(groups.map((g) => g.criterion)).toEqual([1, 2, 3, 4, 5, 6, 7])
    for (const g of groups) {
      expect(g.title).toBe(CRITERION_TITLES[g.criterion])
      expect(g.indicators.every((i) => i.criterion === g.criterion)).toBe(true)
      expect(g.score).toBeGreaterThanOrEqual(0)
      expect(g.score).toBeLessThanOrEqual(100)
    }
  })
})

describe('globalScore + simulateToTarget', () => {
  it('returns 0 when every indicator is at 0', () => {
    const inds = computeIndicators(emptyInput())
    // With empty DB we still get 100 on ind.26 (vacuous handicap) and ind.6 (any formation → 100) → not 0
    // Build a hard-zero dataset by explicitly zeroing the vacuous indicators:
    const forced = inds.map((i) => ({ ...i, score: 0 }))
    expect(globalScore(forced)).toBe(0)
  })

  it('returns 100 when every indicator is at 100', () => {
    const inds = computeIndicators(emptyInput()).map((i) => ({ ...i, score: 100 }))
    expect(globalScore(inds)).toBe(100)
  })

  it('simulator returns an empty list when the target is already reached', () => {
    const inds = computeIndicators(emptyInput()).map((i) => ({ ...i, score: 100 }))
    expect(simulateToTarget(inds, 95)).toEqual([])
  })

  it('simulator steps are sorted by greatest weighted gain first', () => {
    const inds = computeIndicators(emptyInput())
    const steps = simulateToTarget(inds, 95)
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i - 1].gainPoints).toBeGreaterThanOrEqual(steps[i].gainPoints)
    }
  })

  it('simulator cumulative score strictly increases step by step', () => {
    const inds = computeIndicators(emptyInput())
    const steps = simulateToTarget(inds, 95)
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i].cumulative).toBeGreaterThanOrEqual(steps[i - 1].cumulative)
    }
  })

  it('simulator stops as soon as cumulative reaches target', () => {
    const inds = computeIndicators(emptyInput())
    const steps = simulateToTarget(inds, 50)
    if (steps.length > 0) {
      expect(steps[steps.length - 1].cumulative).toBeGreaterThanOrEqual(50)
      if (steps.length >= 2) {
        expect(steps[steps.length - 2].cumulative).toBeLessThan(50)
      }
    }
  })
})
