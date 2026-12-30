import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithQueryClient } from '@/test/query-client'
import type { Company } from '@/lib/types/database'
import { CompanyForm } from './CompanyForm'

const { lookup } = vi.hoisted(() => ({ lookup: vi.fn() }))
vi.mock('../lib/siret-lookup', () => ({ lookupSiret: lookup }))
vi.mock('../hooks/use-opcos', () => ({
  useOpcos: () => ({
    data: [
      { id: 'a', code: 'ATLAS', name: 'Atlas' },
      { id: 'e', code: 'OPCOEP', name: 'OPCO EP' },
    ],
  }),
}))

const onSubmit = vi.fn(async () => {})
const saved = () => (onSubmit.mock.calls as unknown[][])[0][0]

describe('CompanyForm', () => {
  beforeEach(() => {
    onSubmit.mockClear()
  })

  it('fills empty fields from the SIRET, keeps what was typed and finds the OPCO', async () => {
    const address = { street: '1 rue A', postal_code: '69001', city: 'Lyon' }
    lookup.mockResolvedValue({
      siret: '12345678900011', name: 'NOVA', siren: '123456789', naf_code: '6201Z', idccs: ['1486'], address,
    })
    renderWithQueryClient(<CompanyForm onSubmit={onSubmit} />)
    await userEvent.type(screen.getByLabelText(/Nom de l'entreprise/), 'Mon nom')
    await userEvent.type(screen.getByLabelText('SIRET'), '123 456 789 00011')
    await userEvent.click(screen.getByRole('button', { name: 'Compléter' }))
    await waitFor(() => expect(screen.getByLabelText('OPCO')).toHaveValue('a'))
    await userEvent.click(screen.getByRole('button', { name: /Créer/ }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(saved()).toMatchObject({
      name: 'Mon nom', siret: '12345678900011', siren: '123456789', idcc: '1486', opco_id: 'a', address,
    })
  })

  it('keeps the recorded OPCO when the agreement points elsewhere, but offers the other one', async () => {
    renderWithQueryClient(
      <CompanyForm defaultValues={{ id: 'c', name: 'X', idcc: '1486', opco_id: 'e' } as Company} onSubmit={onSubmit} />,
    )
    expect(screen.getByLabelText('OPCO')).toHaveValue('e')
    await userEvent.click(screen.getByRole('button', { name: 'Choisir Atlas' }))
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(saved()).toMatchObject({ opco_id: 'a' })
    expect(saved()).not.toHaveProperty('address')
  })
})
