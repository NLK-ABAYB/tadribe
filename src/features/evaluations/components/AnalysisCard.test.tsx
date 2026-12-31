import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AnalysisCard } from './AnalysisCard'

const mocks = vi.hoisted(() => ({ draft: vi.fn(), save: vi.fn() }))
vi.mock('@/features/ai/hooks/use-ai', () => ({ useSurveyAnalysis: () => ({ mutateAsync: mocks.draft, isPending: false }) }))
vi.mock('../hooks/use-evaluations', () => ({ useSaveAnalysis: () => ({ mutateAsync: mocks.save, isPending: false }) }))

const actions = [{ title: 'Ralentir le rythme', description: 'Deux avis le demandent.' }]

beforeEach(() => {
  mocks.save.mockReset()
  mocks.draft.mockResolvedValue({
    draft: { summary: 'Trois réponses.', strengths: ['Formateur'], weaknesses: [], actions },
    excluded: 0,
  })
})

it('proposes without saving, after what the team has written', async () => {
  const user = userEvent.setup()
  const onProposals = vi.fn()
  render(<AnalysisCard evaluationId="e1" analysis={null} onProposals={onProposals} />)
  const field = screen.getByLabelText('Analyse de l’équipe')

  await user.type(field, 'Notre avis')
  await user.click(screen.getByRole('button', { name: /proposer une analyse/i }))
  expect(field).toHaveValue('Notre avis\n\nTrois réponses.\n\nPoints forts\n- Formateur')
  expect(onProposals).toHaveBeenCalledWith(actions)
  expect(mocks.save).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(mocks.save).toHaveBeenCalledWith({ evaluation_id: 'e1', content: expect.stringContaining('Notre avis') })
})
