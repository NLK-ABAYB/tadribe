import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { toIsoDay } from '@/lib/dates'
import { isInOrder } from '@/features/subcontractors/lib/subcontractors'
import type { ScoringInput } from '../lib/scoring'

/**
 * Extra org-scoped counters the scoring engine needs beyond the ones the
 * feature hooks already expose (formations, trainers, enrollments, evaluations).
 */
export interface QualiopiMetrics
  extends Pick<ScoringInput, 'recentWatch' | 'activeSubcontractors' | 'subcontractorsInOrder'> {
  attendancesCount: number
  enrollmentsWithAttendance: number
  disabilityConsentCount: number
  disabilityCount: number
  complaintsResolvedCount: number
  complaintsCount: number
  improvementActionsCount: number
}

export function useQualiopiMetrics(orgId: string | null | undefined) {
  return useQuery({
    queryKey: ['qualiopi-metrics', orgId],
    queryFn: async (): Promise<QualiopiMetrics> => {
      const now = new Date()
      const today = toIsoDay(now)
      const yearAgo = toIsoDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()))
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

      return {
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
