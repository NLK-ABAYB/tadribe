import type { Tables } from '@/types/supabase'

export type Exam = Tables<'exams'>

export const EXAM_RESULTS = {
  obtenu: 'Réussite',
  partiel: 'Réussite partielle',
  non_obtenu: 'Échec',
  absent: 'Absence',
} as const

export type ExamStep = 'inscrire' | 'en_retard' | 'inscrit' | 'resultat' | 'termine'

export const STEP_LABELS: Record<ExamStep, string> = {
  inscrire: 'Inscription à faire',
  en_retard: 'Inscription en retard',
  inscrit: 'Candidat inscrit',
  resultat: 'Résultat attendu',
  termine: 'Terminé',
}

export function examStep(
  exam: Pick<Exam, 'exam_date' | 'registration_deadline' | 'registered_on' | 'result'>,
  today: string,
): ExamStep {
  if (exam.result) return 'termine'
  if (exam.exam_date < today) return 'resultat'
  if (exam.registered_on) return 'inscrit'
  return exam.registration_deadline && exam.registration_deadline < today ? 'en_retard' : 'inscrire'
}
