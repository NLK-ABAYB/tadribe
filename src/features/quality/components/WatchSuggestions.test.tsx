import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { WatchSuggestions } from './WatchSuggestions'

const state = vi.hoisted(() => ({
  role: 'admin_of',
  run: null as unknown,
  entries: [] as { source_url: string }[],
  save: vi.fn(),
}))
const suggestion = {
  id: 's1',
  category: 'legale',
  title: 'Décret sur les bilans',
  published_on: '2026-12-21',
  source: 'Légifrance',
  source_url: 'https://www.legifrance.gouv.fr/x',
  summary: 'Une durée minimale est fixée.',
  advice: 'Relire vos offres.',
  created_at: '2026-12-31T00:00:00Z',
}

vi.mock('@/features/auth/auth-context', () => ({
  useAuthContext: () => ({
    profile: { id: 'p1', organization_id: 'o1', role: state.role },
    role: { isAdmin: state.role === 'admin_of', isStaff: true },
  }),
}))
vi.mock('@/features/ai/hooks/use-ai', () => ({
  useLastWatchRun: () => ({ data: state.run }),
  useWatchSuggestions: () => ({ data: [suggestion], isLoading: false, isError: false }),
  useStartWatch: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))
vi.mock('../hooks/use-watch', () => ({
  useWatchEntries: () => ({ data: state.entries }),
  useSaveWatchEntry: () => ({ mutateAsync: state.save, isPending: false }),
}))

const run = (daysAgo: number, over = {}) => ({
  status: 'done',
  running: false,
  failed: false,
  created_at: new Date(Date.now() - daysAgo * 86_400_000).toISOString(),
  ...over,
})

beforeEach(() => {
  state.role = 'admin_of'
  state.run = null
  state.entries = []
  state.save.mockReset()
})

describe('<WatchSuggestions />', () => {
  it('records a suggestion only after the person has reviewed the note', async () => {
    const user = userEvent.setup()
    render(<WatchSuggestions />)
    await user.click(screen.getByRole('button', { name: /ajouter au journal/i }))
    expect(state.save).not.toHaveBeenCalled()
    expect(screen.getByLabelText(/ce que cela change pour vous/i)).toHaveValue('')

    await user.type(screen.getByLabelText(/ce que cela change pour vous/i), 'Offres relues')
    await user.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(state.save).toHaveBeenCalledWith(
      expect.objectContaining({
        organization_id: 'o1',
        title: suggestion.title,
        source_url: suggestion.source_url,
        action_taken: 'Offres relues',
        qualiopi_indicators: [23],
      }),
    )
  })

  it('hides what is already in the journal', () => {
    state.entries = [{ source_url: suggestion.source_url }]
    render(<WatchSuggestions />)
    expect(screen.queryByText(suggestion.title)).not.toBeInTheDocument()
    expect(screen.getByText(/tout est déjà dans votre journal/i)).toBeInTheDocument()
  })

  it.each([
    ['no search yet', 'admin_of', null, true],
    ['recent search', 'admin_of', run(2), false],
    ['old search', 'gestionnaire', run(10), true],
    ['failed search', 'admin_of', run(0, { status: 'failed', failed: true }), true],
    ['running search', 'admin_of', run(0, { status: 'running', running: true }), false],
    ['role without the right', 'commercial', run(10), false],
  ])('offers a new search or not: %s', (_, role, last, offered) => {
    state.role = role
    state.run = last
    render(<WatchSuggestions />)
    expect(!!screen.queryByRole('button', { name: /chercher maintenant/i })).toBe(offered)
  })
})
