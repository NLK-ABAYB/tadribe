import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

/**
 * Extra org-scoped counters the scoring engine needs beyond the ones the
 * feature hooks already expose (formations, trainers, enrollments, evaluations).
 */
export interface QualiopiMetrics {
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
      // Run the seven count queries in parallel. Each returns `count` only
      // via HEAD + `count: 'exact'`.
      const [
        attRes,
        enrAttRes,
        disaConsentRes,
        disaRes,
        compResolvedRes,
        compRes,
        improvRes,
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
      ])

      // For enrollments with at least one attendance, deduplicate client-side —
      // PostgREST has no `DISTINCT` and scoping by enrollment_id lets us dedupe.
      const distinctEnrolls = new Set<string>()
      for (const row of (enrAttRes.data ?? []) as { enrollment_id: string }[]) {
        if (row.enrollment_id) distinctEnrolls.add(row.enrollment_id)
      }

      return {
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
