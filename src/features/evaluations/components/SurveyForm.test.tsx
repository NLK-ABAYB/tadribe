import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { parseQuestions } from '../lib/survey'
import { SurveyForm } from './SurveyForm'

const questions = parseQuestions([
  { id: 'q1', text: 'Contenu utile', type: 'rating', scale: 5 },
  { id: 'q2', text: 'Remarques', type: 'text' },
])

describe('SurveyForm', () => {
  it('asks for the missing rating, then sends ratings as numbers', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<SurveyForm questions={questions} onSubmit={onSubmit} isSubmitting={false} />)

    await user.click(screen.getByRole('button', { name: /envoyer/i }))
    expect(screen.getByText('Choisissez une note')).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: '4' }))
    await user.type(screen.getByLabelText('Remarques'), 'Merci')
    await user.click(screen.getByRole('button', { name: /envoyer/i }))
    expect(onSubmit).toHaveBeenCalledWith({ q1: 4, q2: 'Merci' })
  })
})
