import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'

export function useExams(enrollmentId: string) {
  return useQuery({
    queryKey: ['exams', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exams')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('exam_date')
      if (error) throw error
      return data
    },
  })
}

/** Examens de tout l'organisme, et candidats de formations certifiantes sans examen prévu. */
export function useExamBoard() {
  return useQuery({
    queryKey: ['exams', 'board'],
    queryFn: async () => {
      const [exams, candidates] = await Promise.all([
        fetchAll((from, to) =>
          supabase
            .from('exams')
            .select(`
              *,
              enrollments (
                beneficiaries:beneficiary_id (first_name, last_name),
                sessions:session_id (formations:formation_id (title))
              )
            `)
            .order('exam_date')
            .order('id')
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from('enrollments')
            .select(`
              id,
              exams (id),
              beneficiaries:beneficiary_id (first_name, last_name),
              sessions!inner (end_date, formations!inner (title, certification_id))
            `)
            .not('sessions.formations.certification_id', 'is', null)
            .in('status', ['confirme', 'en_formation', 'termine'])
            .order('id')
            .range(from, to),
        ),
      ])
      return { exams, unplanned: candidates.filter((c) => c.exams.length === 0) }
    },
  })
}

export function useSaveExam() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (exam: TablesInsert<'exams'>) => {
      const { error } = await supabase.from('exams').upsert(exam)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['exams'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })
}
