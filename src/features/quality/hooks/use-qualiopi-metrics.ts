import { useQuery } from '@tanstack/react-query'
import { useAuthContext } from '@/features/auth/auth-context'
import { supabase } from '@/lib/supabase'
import { toIsoDay } from '@/lib/dates'
import { isInOrder } from '@/features/subcontractors/lib/subcontractors'
import { coverage, readBlocks, readMapping } from '@/features/catalogue/lib/certification'
import { readProgram } from '@/features/catalogue/lib/program'
import type { ScoringInput } from '../lib/scoring'

/**
 * Extra org-scoped counters the scoring engine needs beyond the ones the
 * feature hooks already expose (formations, trainers, enrollments, evaluations).
 */
export interface QualiopiMetrics
  extends Pick<ScoringInput, 'recentWatch' | 'activeSubcontractors' | 'subcontractorsInOrder' | 'adaptationsNeeded' | 'adaptationsDone' | 'certifyingFormations' | 'alignedFormations' | 'activeFormations' | 'formationsWithResources' | 'finishedEnrollments' | 'assessedEnrollments' | 'team'> {
  attendancesCount: number
  enrollmentsWithAttendance: number
  disabilityConsentCount: number
  disabilityCount: number
  complaintsResolvedCount: number
  complaintsCount: number
  improvementActionsCount: number
}

export function useQualiopiMetrics(orgId: string | null | undefined) {
  const { profile } = useAuthContext()
  const seesTeam = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'
  return useQuery({
    queryKey: ['qualiopi-metrics', orgId, seesTeam],
    queryFn: async (): Promise<QualiopiMetrics> => {
      const now = new Date()
      const today = toIsoDay(now)
      const yearAgo = toIsoDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()))
      const twoYearsAgo = toIsoDay(new Date(now.getFullYear() - 2, now.getMonth(), now.getDate()))
      const [
        attRes,
        enrAttRes,
        disaConsentRes,
        disaRes,
        compResolvedRes,
        compRes,
        improvRes,
        watchRes,
        subcontractorsRes,
        needsRes,
        adaptationsRes,
        membersRes,
        trainingRes,
        finishedRes,
        assessedRes,
        certifyingRes,
        activeFormationsRes,
      ] = await Promise.all([
        supabase.from('attendances').select('id', { count: 'exact', head: true }),
        supabase.from('attendances').select('enrollment_id', { count: 'exact', head: false }),
        supabase
          .from('beneficiaries')
          .select('id', { count: 'exact', head: true })
          .eq('has_disability', true)
          .eq('disability_consent', true),
        supabase.from('beneficiaries').select('id', { count: 'exact', head: true }).eq('has_disability', true),
        supabase
          .from('complaints')
          .select('id', { count: 'exact', head: true })
          .in('status', ['resolu', 'clos']),
        supabase.from('complaints').select('id', { count: 'exact', head: true }),
        supabase.from('improvement_actions').select('id', { count: 'exact', head: true }),
        supabase.from('watch_entries').select('category').gte('recorded_at', yearAgo),
        supabase.from('subcontractors').select('*').eq('is_active', true),
        supabase.from('needs_analyses').select('enrollment_id').not('adaptations', 'is', null),
        supabase.from('individual_adaptations').select('enrollment_id').not('implemented_at', 'is', null),
        supabase
          .from('profiles')
          .select('id')
          .eq('organization_id', orgId!)
          .eq('is_active', true)
          .in('role', ['admin_of', 'gestionnaire', 'commercial', 'formateur']),
        supabase.from('staff_training').select('profile_id').gte('start_date', twoYearsAgo).lte('start_date', today),
        supabase.from('enrollments').select('session_id, beneficiary_id').eq('status', 'termine'),
        supabase
          .from('evaluation_responses')
          .select('beneficiary_id, evaluations!inner (session_id, eval_type)')
          .in('evaluations.eval_type', ['formative', 'sommative']),
        supabase
          .from('formations')
          .select('program_content, certification_mapping, certifications!inner (blocks)')
          .eq('is_active', true),
        supabase.from('formations').select('id, pedagogical_resources (id)').eq('is_active', true),
      ])

      // For enrollments with at least one attendance, deduplicate client-side —
      // PostgREST has no `DISTINCT` and scoping by enrollment_id lets us dedupe.
      const distinctEnrolls = new Set<string>()
      for (const row of (enrAttRes.data ?? []) as { enrollment_id: string }[]) {
        if (row.enrollment_id) distinctEnrolls.add(row.enrollment_id)
      }

      const recentWatch = { legale: 0, metiers: 0, pedagogique: 0, technologique: 0 }
      for (const { category } of watchRes.data ?? []) recentWatch[category] += 1
      const subcontractors = subcontractorsRes.data ?? []

      const adapted = new Set((adaptationsRes.data ?? []).map((a) => a.enrollment_id))
      const needs = needsRes.data ?? []
      const trained = new Set((trainingRes.data ?? []).map((t) => t.profile_id))
      const members = membersRes.data ?? []

      const assessed = new Set((assessedRes.data ?? []).map((r) => `${r.evaluations.session_id}|${r.beneficiary_id}`))
      const finished = finishedRes.data ?? []

      const certifying = certifyingRes.data ?? []
      const activeFormations = activeFormationsRes.data ?? []

      return {
        certifyingFormations: certifying.length,
        alignedFormations: certifying.filter(
          (f) =>
            coverage(
              readBlocks(f.certifications.blocks),
              readMapping(f.certification_mapping),
              readProgram(f.program_content),
            ).complete,
        ).length,
        activeFormations: activeFormations.length,
        formationsWithResources: activeFormations.filter((f) => f.pedagogical_resources.length > 0).length,
        finishedEnrollments: finished.length,
        assessedEnrollments: finished.filter((e) => assessed.has(`${e.session_id}|${e.beneficiary_id}`)).length,
        adaptationsNeeded: needs.length,
        adaptationsDone: needs.filter((n) => adapted.has(n.enrollment_id)).length,
        team: seesTeam ? { members: members.length, trained: members.filter((m) => trained.has(m.id)).length } : null,
        recentWatch,
        activeSubcontractors: subcontractors.length,
        subcontractorsInOrder: subcontractors.filter((s) => isInOrder(s, today)).length,
        attendancesCount: attRes.count ?? 0,
        enrollmentsWithAttendance: distinctEnrolls.size,
        disabilityConsentCount: disaConsentRes.count ?? 0,
        disabilityCount: disaRes.count ?? 0,
        complaintsResolvedCount: compResolvedRes.count ?? 0,
        complaintsCount: compRes.count ?? 0,
        improvementActionsCount: improvRes.count ?? 0,
      }
    },
    enabled: !!orgId,
  })
}
