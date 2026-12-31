import type { SurveyAnalysisDraft } from '@/features/ai/hooks/use-ai'

const section = (title: string, items: string[]) =>
  items.length ? [`${title}\n${items.map((item) => `- ${item}`).join('\n')}`] : []

export function analysisText(draft: SurveyAnalysisDraft): string {
  return [draft.summary, ...section('Points forts', draft.strengths), ...section('À améliorer', draft.weaknesses)].join('\n\n')
}
