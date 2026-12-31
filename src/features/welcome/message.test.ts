import { buildMessage, placeOf, toHtml, type WelcomeData } from '../../../supabase/functions/enrollment-welcome/message'

const DATA: WelcomeData = {
  firstName: 'Léa',
  lastName: 'Morel',
  formation: 'Excel',
  organization: 'Atelier',
  startDate: '2026-03-02',
  endDate: '2026-03-03',
  startTime: '09:00:00',
  location: 'Lieu : Salle Voltaire',
  link: 'https://tadribe.fr/inscription/abc',
}

it('gives the date, the hour, the place and the personal link', () => {
  const { subject, body } = buildMessage(DATA, null)
  expect(subject).toBe('Votre formation « Excel »')
  expect(body).toContain('Début : lundi 2 mars 2026 à 09h00\nFin : mardi 3 mars 2026')
  expect(body).toContain('Lieu : Salle Voltaire')
  expect(body.split(DATA.link)).toHaveLength(2)
})

it('adds the link to a template that does not have it', () => {
  const { subject, body } = buildMessage(DATA, { subject: '{{formation.title}}', body: 'Bonjour {{beneficiary.last_name}}{{inconnu}}' })
  expect(subject).toBe('Excel')
  expect(body).toBe(`Bonjour Morel\n\nVotre convocation et vos documents : ${DATA.link}`)
})

it('escapes the text and keeps the link usable', () => {
  const html = toHtml('<b>Salle & cour</b>\nhttps://tadribe.fr/inscription/abc.', 'https://x.test/p?t=1&k=open')
  expect(html).toContain('&lt;b&gt;Salle &amp; cour&lt;/b&gt;<br/>')
  expect(html).toContain('<a href="https://tadribe.fr/inscription/abc">https://tadribe.fr/inscription/abc</a>.')
  expect(html).toContain('src="https://x.test/p?t=1&amp;k=open"')
})

it('describes the place of the session', () => {
  expect(placeOf({ is_remote: true, locations: null })).toBe('Formation à distance')
  expect(placeOf({ is_remote: false, locations: null })).toBe('Lieu communiqué prochainement')
  expect(placeOf({ is_remote: false, locations: { name: 'Salle A', address: { street: '1 rue X', postal_code: '69001', city: 'Lyon' } } })).toBe(
    'Lieu : Salle A, 1 rue X, 69001 Lyon',
  )
})
