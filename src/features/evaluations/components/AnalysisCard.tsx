import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { DraftButton } from '@/features/ai/components/DraftButton'
import { useSurveyAnalysis, type ActionProposal } from '@/features/ai/hooks/use-ai'
import { formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useSaveAnalysis } from '../hooks/use-evaluations'
import { analysisText } from '../lib/analysis'

interface AnalysisCardProps {
  evaluationId: string
  analysis: Tables<'evaluation_analyses'> | null
  onProposals: (actions: ActionProposal[]) => void
}

/** What the team concludes from a survey: evidence for indicator 30. */
export function AnalysisCard({ evaluationId, analysis, onProposals }: AnalysisCardProps) {
  const draft = useSurveyAnalysis()
  const save = useSaveAnalysis()
  const [text, setText] = useState(analysis?.content ?? '')

  async function handleDraft() {
    try {
      const { draft: proposal, excluded } = await draft.mutateAsync(evaluationId)
      onProposals(proposal.actions)
      // Never over what someone has written
      setText((current) => [current.trim(), analysisText(proposal)].filter(Boolean).join('\n\n'))
      toast.success('Proposition ajoutée. Relisez-la avant d’enregistrer.', {
        description: excluded
          ? `${excluded} commentaire${excluded > 1 ? 's' : ''} sur la santé ou le handicap, à lire vous-même : l’IA ne les a pas reçus.`
          : undefined,
      })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La proposition n’a pas pu être rédigée')
    }
  }

  async function handleSave() {
    try {
      await save.mutateAsync({ evaluation_id: evaluationId, content: text.trim() })
      toast.success('Analyse enregistrée')
    } catch {
      toast.error('L’analyse n’a pas été enregistrée')
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-col items-start justify-between gap-3 space-y-0 sm:flex-row sm:items-center">
        <CardTitle className="text-base">Analyse de l’équipe</CardTitle>
        <DraftButton label="Proposer une analyse" pending={draft.isPending} onClick={handleDraft} />
      </CardHeader>
      <CardContent className="space-y-3">
        <Label htmlFor="survey-analysis" className="sr-only">Analyse de l’équipe</Label>
        <Textarea
          id="survey-analysis"
          rows={text ? 10 : 4}
          placeholder="Ce que vous retenez de cette enquête. L’auditeur vous demandera ce que vous en avez fait."
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            onClick={handleSave}
            disabled={save.isPending || !text.trim() || text.trim() === analysis?.content}
            className="shrink-0"
          >
            Enregistrer
          </Button>
          <p className="text-xs text-muted-foreground">
            {analysis && `Enregistrée le ${formatDay(analysis.updated_at)}. `}
            L’IA reçoit les notes et les commentaires, sans les noms connus de votre organisme ni ce qui touche à la santé.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
