import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Indicator } from '../lib/scoring'
import { AssessmentForm } from './AssessmentForm'

const mutateAsync = vi.fn()
vi.mock('../hooks/use-qualiopi-assessments', () => ({
  useSaveQualiopiAssessment: () => ({ mutateAsync, isPending: false }),
}))
vi.mock('@/features/auth/auth-context', () => ({
  useAuthContext: () => ({ profile: { id: 'p1', organization_id: 'org1' } }),
}))

const indicator = { id: 28, scope: 'entreprise', assessment: null } as Indicator

beforeEach(() => mutateAsync.mockReset().mockResolvedValue(undefined))

describe('AssessmentForm', () => {
  it('exige une justification pour se déclarer conforme', async () => {
    render(<AssessmentForm indicator={indicator} />)
    await userEvent.selectOptions(screen.getByLabelText('Votre évaluation'), 'conforme')
    expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/Preuves/), 'Liste des partenaires')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))
    expect(mutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ indicator_number: 28, status: 'conforme', evidence: 'Liste des partenaires', organization_id: 'org1' }),
    )
  })

  it('ne propose « Non concerné » que si l’indicateur peut être écarté', () => {
    const { unmount } = render(<AssessmentForm indicator={indicator} />)
    expect(screen.getByRole('option', { name: 'Non concerné' })).toBeInTheDocument()
    unmount()
    render(<AssessmentForm indicator={{ ...indicator, id: 4, scope: 'commun' }} />)
    expect(screen.queryByRole('option', { name: 'Non concerné' })).not.toBeInTheDocument()
  })
})
