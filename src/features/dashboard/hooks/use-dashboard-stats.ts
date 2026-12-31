import { STAKEHOLDER_SURVEYS, TEACHING_SURVEY } from '@/features/evaluations/lib/survey'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { addDays, toIsoDay } from '@/lib/dates'
import { readInstallments } from '@/features/contracts/installments'
import { followUps } from '@/features/attendance/lib/absences'
import { toFile } from '@/features/funding/lib/funding'
import { holdsSeat } from '@/features/sessions/lib/seats'
import { amountDue, signed } from '@/features/invoicing/lib/calculations'

export interface DashboardAlert {
  label: string
  href: string
}

export interface DashboardStats {
  companies: { total: number; active: number }
  sessions: { total: number; enCours: number; planifiees: number; terminees: number; cetteSemaine: number }
  enrollments: { total: number; enFormation: number; termines: number }
  invoices: { total: number; enAttente: number; montantDu: number; montantPaye: number; caMoisEnCours: number; facturesEnRetard: number }
  formations: { total: number; active: number }
  trainers: { total: number }
  beneficiaries: { total: number }
  funding: { totalRequested: number; totalGranted: number; enInstruction: number }
  alertes: DashboardAlert[]
}

function startOfWeek(d: Date): string {
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? -6 : 1)
  const monday = new Date(d)
  monday.setDate(diff)
  return monday.toISOString().slice(0, 10)
}

function endOfWeek(d: Date): string {
  const day = d.getDay()
  const diff = d.getDate() - day + (day === 0 ? 0 : 7)
  const sunday = new Date(d)
  sunday.setDate(diff)
  return sunday.toISOString().slice(0, 10)
}

function startOfMonth(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
}

function endOfMonth(d: Date): string {
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return last.toISOString().slice(0, 10)
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async (): Promise<DashboardStats> => {
      const now = new Date()
      const weekStart = startOfWeek(now)
      const weekEnd = endOfWeek(now)
      const monthStart = startOfMonth(now)
      const monthEnd = endOfMonth(now)
      const yearAgo = toIsoDay(new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()))

      const [
        companiesRes,
        sessionsRes,
        sessionsWeekRes,
        enrollmentsRes,
        invoicesRes,
        invoicesMonthRes,
        formationsRes,
        trainersRes,
        beneficiariesRes,
        fundingRes,
        complaintsRes,
        lateActionsRes,
        dueSurveysRes,
        recentCvsRes,
        waitlistRes,
        absencesRes,
        absenceRemindersRes,
        examsRes,
        casesRes,
        contractsRes,
      ] = await Promise.all([
        supabase.from('companies').select('id, is_client'),
        supabase.from('sessions').select('id, status, start_date, max_participants'),
        supabase.from('sessions').select('id').gte('start_date', weekStart).lte('start_date', weekEnd),
        supabase.from('enrollments').select('id, status, session_id, convocation_sent'),
        supabase.from('invoices').select('id, invoice_type, status, total_ttc, amount_paid, due_date'),
        supabase.from('invoices').select('id, invoice_type, amount_paid').gte('payment_date', monthStart).lte('payment_date', monthEnd),
        supabase.from('formations').select('id, is_active'),
        supabase.from('trainers').select('id, is_active, cv_updated_at'),
        supabase.from('beneficiaries').select('id'),
        supabase
          .from('funding_dossiers')
          .select('id, status, amount_requested, amount_granted, deadline_date, enrollments (sessions (start_date))'),
        supabase.from('complaints').select('id', { count: 'exact', head: true }).eq('status', 'ouvert'),
        supabase
          .from('improvement_actions')
          .select('id', { count: 'exact', head: true })
          .in('status', ['planifie', 'en_cours'])
          .lt('due_date', toIsoDay(now)),
        supabase
          .from('evaluations')
          .select('eval_type, evaluation_responses (id)')
          .in('eval_type', ['satisfaction_froid', TEACHING_SURVEY, ...STAKEHOLDER_SURVEYS])
          .eq('is_active', true)
          .lte('scheduled_date', toIsoDay(now)),
        supabase.from('documents').select('trainer_id').eq('document_type', 'cv_formateur').gte('created_at', yearAgo),
        supabase.from('session_waitlist').select('session_id').eq('status', 'en_attente'),
        supabase
          .from('attendances')
          .select('id, enrollment_id, absence_reason, session_slots!inner (slot_date)')
          .eq('is_present', false)
          .is('absence_reason', null),
        supabase.from('absence_reminders').select('enrollment_id, sent_on'),
        supabase
          .from('exams')
          .select('id', { count: 'exact', head: true })
          .is('registered_on', null)
          .gte('exam_date', toIsoDay(now))
          .lte('registration_deadline', addDays(toIsoDay(now), 14)),
        supabase.from('support_cases').select('id', { count: 'exact', head: true }).is('handled_on', null),
        supabase
          .from('training_contracts')
          .select('enrollment_id, installments, invoices (contract_installment), enrollments!inner (status, retraction_deadline)')
          .eq('enrollments.convention_signed', true)
          .lt('enrollments.retraction_deadline', toIsoDay(now)),
      ])

      const companies = companiesRes.data ?? []
      const sessions = sessionsRes.data ?? []
      const sessionsWeek = sessionsWeekRes.data ?? []
      const enrollments = enrollmentsRes.data ?? []
      const invoices = invoicesRes.data ?? []
      const invoicesMonth = invoicesMonthRes.data ?? []
      const formations = formationsRes.data ?? []
      const trainers = trainersRes.data ?? []
      const beneficiaries = beneficiariesRes.data ?? []
      const funding = fundingRes.data ?? []

      const unpaidInvoices = invoices.filter((i) => amountDue(i) > 0)
      const lateInvoices = unpaidInvoices.filter((i) => i.due_date < toIsoDay(now))

      const caMoisEnCours = invoicesMonth.reduce((sum, i) => sum + signed(i, i.amount_paid), 0)

      // Build alerts
      const alertes: DashboardAlert[] = []
      const newCases = casesRes.count ?? 0
      if (newCases > 0) {
        alertes.push({
          label: `${newCases} signalement${newCases > 1 ? 's' : ''} à traiter sans délai`,
          href: '/dashboard/accompagnement',
        })
      }
      const examsToRegister = examsRes.count ?? 0
      if (examsToRegister > 0) {
        alertes.push({
          label: `${examsToRegister} inscription${examsToRegister > 1 ? 's' : ''} à un examen à faire sous 14 jours`,
          href: '/dashboard/examens',
        })
      }
      if (lateInvoices.length > 0) {
        alertes.push({
          label: `${lateInvoices.length} facture${lateInvoices.length > 1 ? 's' : ''} en retard de paiement`,
          href: '/dashboard/paiements',
        })
      }
      const toInvoice = (contractsRes.data ?? [])
        .filter((c) => c.enrollments.status !== 'annule' && c.enrollments.status !== 'abandonne')
        .flatMap((c) =>
          readInstallments(c.installments)
            .filter(
              (line, i) =>
                line.due_on <= addDays(toIsoDay(now), 7) && !c.invoices.some((row) => row.contract_installment === i + 1),
            )
            .map(() => c.enrollment_id),
        )
      if (toInvoice.length > 0) {
        alertes.push({
          label: `${toInvoice.length} échéance${toInvoice.length > 1 ? 's' : ''} de particulier à facturer`,
          href: new Set(toInvoice).size > 1 ? '/dashboard/inscriptions' : `/dashboard/inscriptions/${toInvoice[0]}`,
        })
      }
      const toRemind = absenceRemindersRes.data
        ? followUps(absencesRes.data ?? [], absenceRemindersRes.data, toIsoDay(now)).filter((f) => f.isDue).length
        : 0
      if (toRemind > 0) {
        alertes.push({
          label: `${toRemind} absent${toRemind > 1 ? 's' : ''} à relancer`,
          href: '/dashboard/absences',
        })
      }
      const dossiersToFile = toFile(funding, toIsoDay(now)).length
      if (dossiersToFile > 0) {
        alertes.push({
          label: `${dossiersToFile} dossier${dossiersToFile > 1 ? 's' : ''} de financement à déposer sous 14 jours`,
          href: '/dashboard/financements',
        })
      }
      const newComplaints = complaintsRes.count ?? 0
      if (newComplaints > 0) {
        alertes.push({
          label: `${newComplaints} réclamation${newComplaints > 1 ? 's' : ''} à prendre en charge`,
          href: '/dashboard/reclamations',
        })
      }
      const lateActions = lateActionsRes.count ?? 0
      if (lateActions > 0) {
        alertes.push({
          label: `${lateActions} action${lateActions > 1 ? 's' : ''} d’amélioration en retard`,
          href: '/dashboard/ameliorations',
        })
      }
      const unanswered = (dueSurveysRes.data ?? []).filter((e) => e.evaluation_responses.length === 0)
      for (const [type, label] of [
        ['satisfaction_froid', 'à froid à envoyer'],
        ['satisfaction_entreprise', 'à envoyer aux entreprises'],
        ['satisfaction_financeur', 'à envoyer aux financeurs'],
        [TEACHING_SURVEY, 'sur les cours à envoyer aux apprentis'],
      ]) {
        const count = unanswered.filter((e) => e.eval_type === type).length
        if (count > 0) {
          alertes.push({
            label: `${count} questionnaire${count > 1 ? 's' : ''} ${label}`,
            href: `/dashboard/evaluations?type=${type}`,
          })
        }
      }
      const today = toIsoDay(now)
      const soon = new Map(
        sessions
          .filter((s) => (s.status === 'planifiee' || s.status === 'confirmee') && s.start_date >= today && s.start_date <= addDays(today, 10))
          .map((s) => [s.id, 0]),
      )
      for (const e of enrollments) {
        if (e.status === 'confirme' && !e.convocation_sent && soon.has(e.session_id)) soon.set(e.session_id, soon.get(e.session_id)! + 1)
      }
      const toInvite = [...soon].filter(([, count]) => count > 0)
      if (toInvite.length > 0) {
        const count = toInvite.reduce((sum, [, n]) => sum + n, 0)
        alertes.push({
          label: `${count} convocation${count > 1 ? 's' : ''} à envoyer : la session commence sous 10 jours`,
          href: toInvite.length > 1 ? '/dashboard/sessions' : `/dashboard/sessions/${toInvite[0][0]}`,
        })
      }
      const waiting = new Set((waitlistRes.data ?? []).map((w) => w.session_id))
      const reopened = sessions.filter(
        (s) =>
          waiting.has(s.id) &&
          (s.status === 'planifiee' || s.status === 'confirmee') &&
          enrollments.filter((e) => e.session_id === s.id && holdsSeat(e)).length < (s.max_participants ?? Infinity),
      )
      if (reopened.length > 0) {
        alertes.push({
          label:
            reopened.length > 1
              ? `${reopened.length} sessions ont une place à proposer à la liste d’attente`
              : 'Une session a une place à proposer à la liste d’attente',
          href: reopened.length > 1 ? '/dashboard/sessions' : `/dashboard/sessions/${reopened[0].id}`,
        })
      }
      // Without this answer every CV would look outdated.
      const recentCvs = recentCvsRes.data && new Set(recentCvsRes.data.map((d) => d.trainer_id))
      const oldCvs = recentCvs
        ? trainers.filter((t) => t.is_active !== false && !recentCvs.has(t.id) && (t.cv_updated_at ?? '') < yearAgo).length
        : 0
      if (oldCvs > 0) {
        alertes.push({
          label: `${oldCvs} CV de formateur${oldCvs > 1 ? 's' : ''} à mettre à jour (plus d’un an ou absent)`,
          href: '/dashboard/formateurs',
        })
      }
      const sessionsEnCours = sessions.filter((s) => s.status === 'en_cours')
      const sessionsWithLowFill = sessionsEnCours.filter((s) => {
        if (!s.max_participants || s.max_participants <= 0) return false
        const enrolled = enrollments.filter((e) => e.session_id === s.id && e.status !== 'annule').length
        return enrolled / s.max_participants < 0.5
      })
      if (sessionsWithLowFill.length > 0) {
        alertes.push({
          label: `${sessionsWithLowFill.length} session${sessionsWithLowFill.length > 1 ? 's' : ''} en cours remplie${sessionsWithLowFill.length > 1 ? 's' : ''} à moins de 50 %`,
          href: '/dashboard/sessions',
        })
      }
      const fundingEnInstruction = funding.filter((f) => f.status === 'en_instruction' || f.status === 'depose')
      if (fundingEnInstruction.length > 0) {
        alertes.push({
          label: `${fundingEnInstruction.length} dossier${fundingEnInstruction.length > 1 ? 's' : ''} de financement en attente de réponse`,
          href: '/dashboard/financements',
        })
      }

      return {
        companies: {
          total: companies.length,
          active: companies.filter((c) => c.is_client === true).length,
        },
        sessions: {
          total: sessions.length,
          enCours: sessionsEnCours.length,
          planifiees: sessions.filter((s) => s.status === 'planifiee' || s.status === 'confirmee').length,
          terminees: sessions.filter((s) => s.status === 'terminee').length,
          cetteSemaine: sessionsWeek.length,
        },
        enrollments: {
          total: enrollments.length,
          enFormation: enrollments.filter((e) => e.status === 'en_formation' || e.status === 'confirme').length,
          termines: enrollments.filter((e) => e.status === 'termine').length,
        },
        invoices: {
          total: invoices.length,
          enAttente: unpaidInvoices.length,
          montantDu: Math.max(0, invoices.reduce((sum, i) => sum + amountDue(i), 0)),
          montantPaye: invoices.reduce((sum, i) => sum + signed(i, i.amount_paid), 0),
          caMoisEnCours,
          facturesEnRetard: lateInvoices.length,
        },
        formations: {
          total: formations.length,
          active: formations.filter((f) => f.is_active === true).length,
        },
        trainers: { total: trainers.length },
        beneficiaries: { total: beneficiaries.length },
        funding: {
          totalRequested: funding.reduce((sum, f) => sum + (f.amount_requested ?? 0), 0),
          totalGranted: funding.reduce((sum, f) => sum + (f.amount_granted ?? 0), 0),
          enInstruction: fundingEnInstruction.length,
        },
        alertes,
      }
    },
    staleTime: 30_000,
  })
}
