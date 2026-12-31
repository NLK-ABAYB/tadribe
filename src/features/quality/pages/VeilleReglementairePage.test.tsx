import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { REGULATORY_ITEMS } from '../lib/regulatory-watch'
import { VeilleReglementairePage } from './VeilleReglementairePage'

vi.mock('../components/WatchJournal', () => ({ WatchJournal: () => null }))
vi.mock('../components/WatchSuggestions', () => ({ WatchSuggestions: () => null }))

function renderPage() {
  return render(
    <MemoryRouter>
      <VeilleReglementairePage />
    </MemoryRouter>,
  )
}

describe('<VeilleReglementairePage />', () => {
  it('renders the page heading and description', () => {
    renderPage()
    expect(
      screen.getByRole('heading', { name: /veille réglementaire/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/suivi des évolutions réglementaires/i),
    ).toBeInTheDocument()
  })

  it('links every item to its source and says when they were reviewed', () => {
    renderPage()
    expect(screen.getByText(/nouveau référentiel à 33 indicateurs/i)).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /voir la source/i })).toHaveLength(REGULATORY_ITEMS.length)
    expect(screen.getByText(/relus par tadribe le \d{2}\/\d{2}\/\d{4}/i)).toBeInTheDocument()
  })

  it('filters items matching the search term', async () => {
    const user = userEvent.setup()
    renderPage()

    const input = screen.getByPlaceholderText(/rechercher/i)
    await user.type(input, 'CPF')

    expect(screen.getByText(/portée à 150 €/i)).toBeInTheDocument()
    expect(screen.queryByText(/nouveau référentiel/i)).not.toBeInTheDocument()
  })

  it('shows the empty state when no item matches the search', async () => {
    const user = userEvent.setup()
    renderPage()

    const input = screen.getByPlaceholderText(/rechercher/i)
    await user.type(input, 'zzz-no-match-zzz')

    expect(screen.getByText(/aucun résultat/i)).toBeInTheDocument()
  })

  it('displays the aggregate counts (critiques, actions, total)', () => {
    renderPage()
    expect(screen.getByText(String(REGULATORY_ITEMS.length))).toBeInTheDocument()
    // Heading labels for the three summary cards
    expect(screen.getByText(/points critiques/i)).toBeInTheDocument()
    expect(screen.getByText(/actions requises/i)).toBeInTheDocument()
    expect(screen.getByText(/total des éléments/i)).toBeInTheDocument()
  })
})
