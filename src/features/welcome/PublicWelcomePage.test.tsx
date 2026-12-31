import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { server, SUPABASE_REST } from '@/test/msw-server'
import { renderWithQueryClient } from '@/test/query-client'
import { PublicWelcomePage } from './PublicWelcomePage'
import type { PublicWelcome } from './use-welcome'

const WELCOME = {
  beneficiary: { first_name: 'Léa', last_name: 'Morel' },
  organization: { name: 'Atelier', email: 'contact@atelier.test', phone: null },
  formation: { title: 'Excel', prerequisites: null },
  session: { start_date: '2026-03-02', end_date: '2026-03-03', is_remote: false, remote_url: null },
  location: { name: 'Salle Voltaire', address: null },
  trainer: null,
  slots: [
    { slot_date: '2026-03-02', start_time: '09:00:00', end_time: '12:30:00' },
    { slot_date: '2026-03-02', start_time: '13:30:00', end_time: '17:00:00' },
  ],
  disability_contact: null,
  has_booklet: false,
  has_rules: true,
  rules_accepted_at: null,
} as unknown as PublicWelcome

function show() {
  renderWithQueryClient(
    <MemoryRouter initialEntries={['/inscription/tok']}>
      <Routes>
        <Route path="/inscription/:token" element={<PublicWelcomePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

it('records the agreement to the rules with the name of the person', async () => {
  let accepted: unknown = null
  server.use(
    http.post(`${SUPABASE_REST}/rpc/get_enrollment_welcome`, () =>
      HttpResponse.json({ ...WELCOME, rules_accepted_at: accepted ? '2026-02-20T10:00:00Z' : null }),
    ),
    http.post(`${SUPABASE_REST}/rpc/accept_internal_rules`, async ({ request }) => {
      accepted = await request.json()
      return new HttpResponse(null, { status: 204 })
    }),
  )
  show()
  expect(await screen.findByText('lundi 2 mars 2026 : 09h00-12h30, 13h30-17h00')).toBeInTheDocument()
  expect(screen.queryByText('Livret d’accueil')).not.toBeInTheDocument()

  const button = screen.getByRole('button', { name: 'Accepter le règlement' })
  await userEvent.type(screen.getByLabelText('Vos prénom et nom'), 'Léa Morel')
  expect(button).toBeDisabled()
  await userEvent.click(screen.getByRole('checkbox'))
  await userEvent.click(button)

  expect(await screen.findByText(/accepté le 20\/02\/2026/)).toBeInTheDocument()
  expect(accepted).toEqual({ p_token: 'tok', p_name: 'Léa Morel' })
})

it('says when the link no longer works', async () => {
  server.use(http.post(`${SUPABASE_REST}/rpc/get_enrollment_welcome`, () => HttpResponse.json(null)))
  show()
  await waitFor(() => expect(screen.getByText('Dossier indisponible')).toBeInTheDocument())
})
