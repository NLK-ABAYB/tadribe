import { useQuery } from '@tanstack/react-query'
import { useAuthContext } from '@/features/auth/auth-context'
import { supabase } from '@/lib/supabase'
import { fetchAll } from '@/lib/fetch-all'
import { toIsoDay } from '@/lib/dates'
import { isInOrder } from '@/features/subcontractors/lib/subcontractors'
import { coverage, readBlocks, readMapping } from '@/features/catalogue/lib/certification'
import { readProgram } from '@/features/catalogue/lib/program'
import { readCalendar } from '@/features/alternance/calendar'
import { TEACHING_SURVEY } from '@/features/evaluations/lib/survey'
import { hasReport, isChecklistDone } from '@/features/apprenticeship/lib/apprenticeship'
import type { ScoringInput } from '../lib/scoring'

/** Ce que le calcul demande en plus des formations, formateurs, inscriptions et enquêtes. */
export type QualiopiMetrics = Omit<ScoringInput, 'formations' | 'trainers' | 'enrollments' | 'evaluations'>

const head = { count: 'exact', head: true } as const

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

      const [lists, results] = await Promise.all([Promise.all([
        fetchAll((from, to) =>
          supabase.from('attendances').select('id, enrollment_id, is_present, absence_reason').order('id').range(from, to),
        ),
        fetchAll((from, to) =>
          supabase.from('needs_analyses').select('enrollment_id, adaptations').order('id').range(from, to),
        ),
        fetchAll((from, to) =>
          supabase.from('individual_adaptations').select('enrollment_id').not('implemented_at', 'is', null).order('id').range(from, to),
        ),
        fetchAll((from, to) =>
          supabase.from('enrollments').select('session_id, beneficiary_id').eq('status', 'termine').order('id').range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('evaluation_responses')
            .select('beneficiary_id, evaluations!inner (session_id, eval_type)')
            .in('evaluations.eval_type', ['formative', 'sommative'])
            .order('id')
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('sessions')
            .select('trainer_id, location_id, is_remote, remote_url')
            .or('status.is.null,status.neq.annulee')
            .order('id')
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('enrollments')
            .select(`
              apprentice_checklist,
              beneficiaries:beneficiary_id!inner (birth_date, tutor_contact_id, is_apprentice),
              sessions:session_id (start_date, alternance_calendar),
              apprenticeship_periods (id),
              apprentice_visits (summary)
            `)
            .eq('beneficiaries.is_apprentice', true)
            .in('status', ['en_formation', 'termine'])
            .order('id')
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('enrollments')
            .select('exams (registered_on), sessions!inner (formations!inner (certification_id))')
            .not('sessions.formations.certification_id', 'is', null)
            .eq('status', 'termine')
            .order('id')
            .range(from, to),
        ),
      ]), Promise.all([
        supabase.from('beneficiary_private').select('id', head).eq('has_disability', true).eq('disability_consent', true),
        supabase.from('beneficiary_private').select('id', head).eq('has_disability', true),
        supabase.from('beneficiaries').select('id', head).eq('is_apprentice', true),
        supabase.from('complaints').select('id', head).in('status', ['resolu', 'clos']),
        supabase.from('complaints').select('id', head),
        supabase.from('improvement_actions').select('id', head),
        supabase.from('quality_reviews').select('kind').gte('review_date', yearAgo).lte('review_date', today),
        supabase.from('funding_dossiers').select('id', head),
        supabase.from('watch_entries').select('category, action_taken').gte('recorded_at', yearAgo),
        supabase.from('subcontractors').select('*').eq('is_active', true),
        supabase
          .from('profiles')
          .select('id, is_referent_handicap, is_referent_mobilite')
          .eq('organization_id', orgId!)
          .eq('is_active', true)
          .in('role', ['admin_of', 'gestionnaire', 'commercial', 'formateur']),
        supabase.from('staff_training').select('profile_id').gte('start_date', twoYearsAgo).lte('start_date', today),
        supabase.from('trainer_competencies').select('trainer_id').eq('validated', true),
        supabase
          .from('formations')
          .select('program_content, certification_mapping, certifications!inner (blocks)')
          .eq('is_active', true),
        supabase.from('formations').select('id, pedagogical_resources (id)').eq('is_active', true),
        supabase.from('support_actions').select('kind').gte('action_date', yearAgo).lte('action_date', today),
        supabase.from('outcome_followups').select('id', head).neq('situation', 'sans_reponse').gte('answered_on', yearAgo),
        supabase.from('partnerships').select('contributions').eq('is_active', true),
        supabase.from('partner_exchanges').select('id', head).gte('held_on', yearAgo).lte('held_on', today),
        supabase
          .from('evaluations')
          .select('id, evaluation_responses!inner (id), teaching_reviews (id)')
          .eq('eval_type', TEACHING_SURVEY)
          .gte('evaluation_responses.submitted_at', yearAgo),
        supabase.from('improvement_actions').select('source_id').eq('source_type', 'evaluation'),
        supabase.from('disability_partners').select('id', head).eq('is_active', true),
      ])])
      const failed = results.find((r) => r.error)
      if (failed?.error) throw failed.error
      const [attendances, needs, adaptations, finished, responses, sessions, apprenticeships, certified] = lists

      const [
        consented, disabled, apprentices, resolved, complaints, improvements, reviews, funding,
        watchRes, subcontractorsRes, membersRes, trainingRes, competenciesRes, certifyingRes, resourcesRes,
        supportRes, outcomesRes, partnersRes, exchangesRes, teachingRes, surveyActionsRes, disabilityPartnersRes,
      ] = results

      const recentWatch: ScoringInput['recentWatch'] = {
        legale: { total: 0, used: 0 },
        metiers: { total: 0, used: 0 },
        pedagogique: { total: 0, used: 0 },
        technologique: { total: 0, used: 0 },
      }
      for (const entry of watchRes.data ?? []) {
        recentWatch[entry.category].total += 1
        if (entry.action_taken?.trim()) recentWatch[entry.category].used += 1
      }

      const absences = attendances.filter((a) => a.is_present === false)
      const asked = needs.filter((n) => n.adaptations?.trim())
      const adapted = new Set(adaptations.map((a) => a.enrollment_id))
      const assessed = new Set(responses.map((r) => `${r.evaluations.session_id}|${r.beneficiary_id}`))
      const subcontractors = subcontractorsRes.data ?? []
      const members = membersRes.data ?? []
      const trained = new Set((trainingRes.data ?? []).map((t) => t.profile_id))
      const certifying = certifyingRes.data ?? []
      const teaching = teachingRes.data ?? []
      const acted = new Set((surveyActionsRes.data ?? []).map((a) => a.source_id))

      return {
        analysedEnrollments: new Set(needs.map((n) => n.enrollment_id)),
        attendedEnrollments: new Set(attendances.map((a) => a.enrollment_id)),
        absencesCount: absences.length,
        absencesHandled: absences.filter((a) => a.absence_reason !== null).length,
        adaptationsNeeded: asked.length,
        adaptationsDone: asked.filter((n) => adapted.has(n.enrollment_id)).length,
        certifyingFormations: certifying.length,
        alignedFormations: certifying.filter(
          (f) =>
            coverage(
              readBlocks(f.certifications.blocks),
              readMapping(f.certification_mapping),
              readProgram(f.program_content),
            ).complete,
        ).length,
        formationsWithResources: new Set(
          (resourcesRes.data ?? []).filter((f) => f.pedagogical_resources.length > 0).map((f) => f.id),
        ),
        finishedEnrollments: finished.length,
        assessedEnrollments: finished.filter((e) => assessed.has(`${e.session_id}|${e.beneficiary_id}`)).length,
        sessions: {
          total: sessions.length,
          withPlace: sessions.filter((s) => (s.is_remote ? !!s.remote_url : !!s.location_id)).length,
          withTrainer: sessions.filter((s) => s.trainer_id).length,
          remote: sessions.filter((s) => s.is_remote).length,
        },
        apprenticesCount: apprentices.count ?? 0,
        apprenticeships: {
          total: apprenticeships.length,
          followed: apprenticeships.filter((a) => a.apprenticeship_periods.length > 0 && a.apprentice_visits.some(hasReport)).length,
          planned: apprenticeships.filter((a) => readCalendar(a.sessions?.alternance_calendar ?? null)).length,
          informed: apprenticeships.filter(isChecklistDone).length,
        },
        exams: {
          total: certified.length,
          registered: certified.filter((e) => e.exams.some((x) => x.registered_on)).length,
        },
        cfa: {
          councils: (reviews.data ?? []).filter((r) => r.kind === 'conseil').length,
          supportActions: (supportRes.data ?? []).filter((a) => a.kind === 'accompagnement').length,
          insertionActions: (supportRes.data ?? []).filter((a) => a.kind === 'insertion').length,
          outcomes: outcomesRes.count ?? 0,
        },
        partners: {
          active: partnersRes.data?.length ?? 0,
          designing: (partnersRes.data ?? []).filter((p) => p.contributions.includes('conception')).length,
          exchanges: exchangesRes.count ?? 0,
        },
        teaching: {
          answered: teaching.length,
          shared: teaching.filter((e) => e.teaching_reviews).length,
          acted: teaching.filter((e) => acted.has(e.id)).length,
        },
        trainersValidated: new Set((competenciesRes.data ?? []).map((c) => c.trainer_id)),
        referents: {
          handicap: members.some((m) => m.is_referent_handicap),
          mobilite: members.some((m) => m.is_referent_mobilite),
        },
        disabilityPartners: disabilityPartnersRes.count ?? 0,
        disabilityCount: disabled.count ?? 0,
        disabilityConsentCount: consented.count ?? 0,
        hasFunding: (funding.count ?? 0) > 0,
        complaintsCount: complaints.count ?? 0,
        complaintsResolvedCount: resolved.count ?? 0,
        improvementActionsCount: improvements.count ?? 0,
        recentReviewsCount: (reviews.data ?? []).filter((r) => r.kind === 'qualite').length,
        recentWatch,
        activeSubcontractors: subcontractors.length,
        subcontractorsInOrder: subcontractors.filter((s) => isInOrder(s, today)).length,
        team: seesTeam ? { members: members.length, trained: members.filter((m) => trained.has(m.id)).length } : null,
      }
    },
    enabled: !!orgId,
  })
}
