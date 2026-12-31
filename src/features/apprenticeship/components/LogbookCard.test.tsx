import { beforeEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LogbookCard } from './LogbookCard'

const mocks = vi.hoisted(() => ({ role: '', comment: vi.fn(), save: vi.fn() }))
vi.mock('@/features/auth/auth-context', () => ({
  useAuthContext: () => ({
    profile: { id: 'p', organization_id: 'o' },
    role: { role: mocks.role, isStaff: mocks.role === 'gestionnaire' },
  }),
}))
vi.mock('../hooks/use-apprenticeship', () => ({
  usePeriods: () => ({
    data: [{ id: 'per', period_start: '2026-09-01', period_end: '2026-09-30', centre_work: 'Lire un plan', company_work: 'Chantier A', apprentice_comment: 'Très bien', apprentice_comment_at: '2026-10-01' }],
  }),
  useCommentPeriod: () => ({ mutateAsync: mocks.comment, isPending: false }),
  useSavePeriod: () => ({ mutateAsync: mocks.save, isPending: false }),
}))

beforeEach(() => mocks.comment.mockReset())

it('lets the employer write only its own comment', async () => {
  mocks.role = 'entreprise'
  const user = userEvent.setup()
  render(<LogbookCard enrollmentId="e" />)
  expect(screen.getByText('Très bien')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /ajouter une période/i })).not.toBeInTheDocument()
  await user.type(screen.getByLabelText('Avis de l’entreprise'), 'Autonome')
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(mocks.comment).toHaveBeenCalledWith({ id: 'per', comment: 'Autonome' })
})

it('lets the centre write periods but no comment', () => {
  mocks.role = 'gestionnaire'
  render(<LogbookCard enrollmentId="e" />)
  expect(screen.getByRole('button', { name: /ajouter une période/i })).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  expect(screen.getByText('Pas encore donné')).toBeInTheDocument()
})
