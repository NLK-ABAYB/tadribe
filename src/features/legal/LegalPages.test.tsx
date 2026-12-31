import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { DataProcessingPage, LegalNoticePage, PrivacyPage } from './LegalPages'
import { LegalLinks } from './LegalLinks'

const config = vi.hoisted(() => ({ publisher: null as object | null }))
vi.mock('./publisher', async (original) => ({
  ...(await original<typeof import('./publisher')>()),
  get PUBLISHER() {
    return config.publisher
  },
}))

const show = (page: ReactNode) => render(<MemoryRouter>{page}</MemoryRouter>)

afterEach(() => {
  config.publisher = null
})

it('hides the pages and their links until the publisher is known', () => {
  show(<><LegalNoticePage /><LegalLinks /></>)
  expect(screen.queryByText('Éditeur')).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Mentions légales' })).not.toBeInTheDocument()
})

it('shows who publishes the site and how to reach them', () => {
  config.publisher = {
    name: 'Atelier Test', registration: 'RCS Lyon 123 456 789', address: '1 rue Test, 69001 Lyon',
    phone: '04 00 00 00 00', email: 'contact@site.test', director: 'Léa Morel',
  }
  const { unmount } = show(<LegalNoticePage />)
  for (const text of [/Atelier Test/, /RCS Lyon 123 456 789/, /04 00 00 00 00/, /Léa Morel/]) {
    expect(screen.getByText(text)).toBeInTheDocument()
  }
  unmount()
  show(<><PrivacyPage /><DataProcessingPage /></>)
  expect(screen.getAllByRole('link', { name: 'contact@site.test' })).toHaveLength(2)
  expect(screen.getAllByText('Supabase')).toHaveLength(2)
})
