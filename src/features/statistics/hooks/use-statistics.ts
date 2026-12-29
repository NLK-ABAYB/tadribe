import { useQuery } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'

export function useStatInvoices(year: number) {
  return useQuery({
    queryKey: ['invoices', 'statistics', year],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('invoices')
          .select(`
            invoice_type, status, issue_date, total_ht, recipient_name,
            sessions:session_id (formations:formation_id (title)),
            funding_dossiers:funding_dossier_id (funder_name),
            invoice_lines (total_ht, formations:formation_id (title))
          `)
          .gte('issue_date', `${year}-01-01`)
          .lte('issue_date', `${year}-12-31`)
          .order('id')
          .range(from, to),
      ),
  })
}

export function useStatOpportunities() {
  return useQuery({
    queryKey: ['opportunities', 'statistics'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase.from('opportunities').select('stage, amount, probability, created_at').order('id').range(from, to),
      ),
  })
}

export function useStatSurveys() {
  return useQuery({
    queryKey: ['evaluations', 'statistics'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('evaluations')
          .select(`
            questions, evaluation_responses (answers),
            sessions:session_id (
              end_date, formations:formation_id (title), trainers:trainer_id (first_name, last_name)
            )
          `)
          .in('eval_type', ['satisfaction_chaud', 'satisfaction_froid'])
          .order('id')
          .range(from, to),
      ),
  })
}
