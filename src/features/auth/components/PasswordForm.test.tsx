import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const updatePassword = vi.fn()
vi.mock('@/lib/hooks/use-auth', () => ({ updatePassword: (password: string) => updatePassword(password) }))

import { PasswordForm } from './PasswordForm'

describe('PasswordForm', () => {
  beforeEach(() => updatePassword.mockReset())

  it('refuses two different passwords', async () => {
    const user = userEvent.setup()
    render(<PasswordForm />)
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'motdepasse1')
    await user.type(screen.getByLabelText('Confirmation'), 'motdepasse2')
    await user.click(screen.getByRole('button'))
    expect(await screen.findByText(/sont différents/)).toBeInTheDocument()
    expect(updatePassword).not.toHaveBeenCalled()
  })

  it('saves the password, then calls onSuccess', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    render(<PasswordForm onSuccess={onSuccess} />)
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'motdepasse1')
    await user.type(screen.getByLabelText('Confirmation'), 'motdepasse1')
    await user.click(screen.getByRole('button'))
    await waitFor(() => expect(onSuccess).toHaveBeenCalled())
    expect(updatePassword).toHaveBeenCalledWith('motdepasse1')
  })
})
