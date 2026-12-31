import { useParams } from 'react-router-dom'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent } from '@/components/ui/card'
import { LegalLinks } from '@/features/legal/LegalLinks'
import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/supabase'
import { SurveyForm } from '../components/SurveyForm'
import { isOneOf, parseQuestions, STAKEHOLDER_SURVEYS, TEACHING_SURVEY, type Answers } from '../lib/survey'

interface PublicSurvey {
  title: string
  description: string | null
  questions: Json
  eval_type: string
  formation: string
  organization: string
}

const HEADINGS: Record<string, string> = {
  satisfaction_financeur: 'Votre avis sur notre collaboration',
  [TEACHING_SURVEY]: 'Votre avis sur les cours',
}

export function PublicSurveyPage() {
  const { token = '' } = useParams<{ token: string }>()
  const { data: survey, isLoading, isError } = useQuery({
    queryKey: ['public-survey', token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_public_survey', { token })
      if (error) throw error
      return data as unknown as PublicSurvey | null
    },
    retry: false,
  })
  const submit = useMutation({
    mutationFn: async (answers: Answers) => {
      const { error } = await supabase.rpc('submit_public_survey', { token, answers })
      if (error) throw new Error(error.message)
    },
  })

  const fromStakeholder = !!survey && isOneOf(STAKEHOLDER_SURVEYS, survey.eval_type)

  async function handleSubmit(answers: Answers) {
    try {
      await submit.mutateAsync(answers)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Vos réponses n’ont pas été envoyées')
    }
  }

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-xl space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : isError || !survey ? (
          <Card>
            <CardContent className="py-10 text-center">
              <h1 className="text-xl font-semibold">Questionnaire indisponible</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Le lien est incomplet ou l’enquête est terminée. Demandez un nouveau lien à votre organisme de formation.
              </p>
            </CardContent>
          </Card>
        ) : submit.isSuccess ? (
          <Card>
            <CardContent className="py-10 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
              <h1 className="mt-4 text-xl font-semibold">Merci pour votre avis</h1>
              <p className="mt-2 text-sm text-muted-foreground">Vos réponses ont été transmises à {survey.organization}.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <header className="space-y-2">
              <p className="text-sm text-muted-foreground">{survey.organization}</p>
              <h1 className="text-3xl font-semibold tracking-tight">{HEADINGS[survey.eval_type] ?? 'Votre avis sur la formation'}</h1>
              <p className="text-muted-foreground">{survey.formation}</p>
              {!fromStakeholder && <p className="text-sm text-muted-foreground">Vos réponses sont anonymes.</p>}
            </header>
            <Card>
              <CardContent className="pt-6">
                <SurveyForm
                  questions={parseQuestions(survey.questions)}
                  onSubmit={handleSubmit}
                  isSubmitting={submit.isPending}
                  askName={fromStakeholder}
                />
              </CardContent>
            </Card>
          </>
        )}
        <LegalLinks />
      </div>
    </main>
  )
}
