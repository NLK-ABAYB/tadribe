import { expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithQueryClient } from '@/test/query-client'
import { FundingForm } from '@/features/funding/components/FundingForm'
import { EnrollmentForm } from './EnrollmentForm'

vi.mock('@/features/beneficiaries/hooks/use-beneficiaries', () => ({
  useBeneficiaries: () => ({ data: [{ id: 'b1', first_name: 'Alice', last_name: 'Durand', company_id: 'c1' }] }),
}))
vi.mock('@/features/sessions/hooks/use-sessions', () => ({
  useSessions: () => ({ data: [{ id: 's1', start_date: '2026-05-01', formations: { title: 'Excel' } }] }),
}))
vi.mock('@/features/enrollments/hooks/use-enrollments', () => ({ useEnrollments: () => ({ data: [] }) }))

it('links the enrollment to the company of the beneficiary and sends no empty text', async () => {
  const onSubmit = vi.fn()
  renderWithQueryClient(<EnrollmentForm onSubmit={onSubmit} />)
  await userEvent.selectOptions(screen.getByLabelText(/^session/i), 's1')
  await userEvent.selectOptions(screen.getByLabelText(/bénéficiaire/i), 'b1')
  await userEvent.click(screen.getByRole('button', { name: /inscrire/i }))
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ company_id: 'c1', contract_type: null, notes: null }),
  )
  expect(Object.values(onSubmit.mock.calls[0][0])).not.toContain('')
})

it('sends blank dates, ids and amounts of a funding file as null, not as 0 or text', async () => {
  const onSubmit = vi.fn()
  renderWithQueryClient(<FundingForm onSubmit={onSubmit} />)
  await userEvent.selectOptions(screen.getByLabelText(/^type/i), 'cpf')
  await userEvent.type(screen.getByLabelText(/montant demandé/i), '1200.5')
  await userEvent.click(screen.getByRole('button', { name: /créer/i }))
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ amount_requested: 1200.5, amount_granted: null, deadline_date: null, enrollment_id: null }),
  )
})
