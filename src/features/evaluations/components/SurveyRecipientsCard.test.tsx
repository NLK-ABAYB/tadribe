import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server, SUPABASE_REST, SUPABASE_URL } from '@/test/msw-server'
import { renderWithQueryClient } from '@/test/query-client'
import { buildSurveyMail, toHtml } from '../../../../supabase/functions/survey-send/message'
import { SurveyRecipientsCard } from './SurveyRecipientsCard'

const person = (id: string, values = {}) => ({
  beneficiary_id: id, company_id: null, name: `Personne ${id}`, email: `${id}@site.test`,
  sent_at: null, reminded_at: null, last_error: null, ...values,
})

function setup(recipients: object[], responses = 0) {
  const sent: unknown[] = []
  server.use(
    http.post(`${SUPABASE_REST}/rpc/survey_recipients`, () => HttpResponse.json(recipients)),
    http.post(`${SUPABASE_URL}/functions/v1/survey-send`, async ({ request }) => {
      sent.push(await request.json())
      return HttpResponse.json({ sent: 1, failed: [] })
    }),
  )
  renderWithQueryClient(<SurveyRecipientsCard evaluationId="ev" responses={responses} />)
  return sent
}

describe('SurveyRecipientsCard', () => {
  it('sends only to people with an address who were not invited yet', async () => {
    const sent = setup([person('a'), person('b', { email: null }), person('c', { sent_at: '2026-03-02T08:00:00Z' })])
    await userEvent.click(await screen.findByRole('button', { name: 'Envoyer à 1 destinataire' }))
    await waitFor(() => expect(sent).toEqual([{ evaluation_id: 'ev', recipient_ids: ['a'], reminder: false }]))
    expect(screen.getByText('Adresse email à compléter')).toBeInTheDocument()
  })

  it('offers one reminder while answers are missing', async () => {
    const invited = { sent_at: '2026-03-02T08:00:00Z' }
    const sent = setup([person('a', invited), person('b', { ...invited, reminded_at: '2026-03-09T08:00:00Z' })], 1)
    await userEvent.click(await screen.findByRole('button', { name: 'Relancer' }))
    await waitFor(() => expect(sent).toEqual([{ evaluation_id: 'ev', recipient_ids: ['a'], reminder: true }]))
  })

  it('offers nothing once everybody answered', async () => {
    setup([person('a', { sent_at: '2026-03-02T08:00:00Z' })], 1)
    expect(await screen.findByText('Personne a')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Relancer' })).not.toBeInTheDocument()
  })
})

describe('survey email', () => {
  const mail = { type: 'satisfaction_chaud', firstName: 'Léa', formation: 'Word & Excel', organization: 'Atelier', link: 'https://site.test/satisfaction/abc', reminder: false }

  it('gives the link once, escapes the text and does not track the reader', () => {
    const { subject, body } = buildSurveyMail(mail)
    expect(subject).toBe('Votre avis sur la formation « Word & Excel »')
    const html = toHtml(body, mail.link)
    expect(html).toContain('Word &amp; Excel')
    expect(html.match(/<a href="https:\/\/site\.test\/satisfaction\/abc">/g)).toHaveLength(1)
    expect(html).not.toContain('<img')
  })

  it.each(['satisfaction_chaud', 'satisfaction_froid', 'satisfaction_entreprise', 'evaluation_enseignements'])('has a text for %s', (type) => {
    const { subject, body } = buildSurveyMail({ ...mail, type, firstName: null, reminder: true })
    expect(subject).toMatch(/^Rappel : votre avis/)
    expect(body).toMatch(/^Bonjour,/)
    expect(body).toContain('Vous avez déjà répondu ?')
  })
})
