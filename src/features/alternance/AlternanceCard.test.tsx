import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithQueryClient } from '@/test/query-client'

const mutateAsync = vi.fn()
vi.mock('@/features/sessions/hooks/use-sessions', () => ({ useUpdateSession: () => ({ mutateAsync, isPending: false }) }))
vi.mock('@/features/auth/auth-context', () => ({ useAuthContext: () => ({ organization: null }) }))

import { AlternanceCard } from './AlternanceCard'

const session = { id: 's1', start_date: '2026-09-07', end_date: '2026-09-25', alternance_calendar: null }

describe('AlternanceCard', () => {
  beforeEach(() => mutateAsync.mockReset())

  it('n’affiche rien aux apprentis tant que le calendrier n’existe pas', () => {
    renderWithQueryClient(<AlternanceCard session={session} formation="CAP" />)
    expect(screen.queryByText('Calendrier de l’alternance')).not.toBeInTheDocument()
  })

  it('part des séances, change une semaine et enregistre', async () => {
    const user = userEvent.setup()
    renderWithQueryClient(<AlternanceCard session={session} formation="CAP" slotDays={['2026-09-08']} editable />)
    await user.click(screen.getByRole('button', { name: 'Créer' }))
    await user.click(screen.getByRole('button', { name: 'Partir des séances prévues' }))
    await user.click(screen.getByRole('button', { name: /07-11\/09/ }))
    expect(screen.getByText(/Des séances sont prévues/)).toHaveTextContent('07-11/09')
    await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(mutateAsync).toHaveBeenCalledWith({
      id: 's1',
      alternance_calendar: {
        weeks: { '2026-09-07': 'entreprise', '2026-09-14': 'entreprise', '2026-09-21': 'entreprise' },
        note: '',
      },
    })
  })
})
