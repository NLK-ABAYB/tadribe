import { expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ComplaintHelp } from './ComplaintHelp'

const ask = vi.hoisted(() => vi.fn())
vi.mock('@/features/ai/hooks/use-ai', () => ({
  useComplaintHelp: () => ({
    mutateAsync: ask,
    isPending: false,
    data: { causes: ['Salle réservée deux fois'], checks: ['Relire la réservation'], response: 'Bonjour,\nCordialement,' },
  }),
}))

it('keeps only what the person picks', async () => {
  const user = userEvent.setup()
  const onCause = vi.fn()
  const onResponse = vi.fn()
  render(<ComplaintHelp complaintId="c1" onCause={onCause} onResponse={onResponse} />)

  await user.click(screen.getByRole('button', { name: /proposer des pistes/i }))
  expect(ask).toHaveBeenCalledWith('c1')
  expect(onCause).not.toHaveBeenCalled()

  await user.click(screen.getByRole('button', { name: 'Retenir' }))
  await user.click(screen.getByRole('button', { name: /reprendre/i }))
  expect(onCause).toHaveBeenCalledWith('Salle réservée deux fois')
  expect(onResponse).toHaveBeenCalledWith('Bonjour,\nCordialement,')
})
