import { ALERT_KINDS, buildDigest, describeAlerts, type AlertRow } from '../../../supabase/functions/alert-digest/alerts'
import migration from '../../../supabase/migrations/056_alerts.sql?raw'

const row = (kind: string, values: Partial<AlertRow> = {}): AlertRow => ({ kind, count: 1, target: null, days: null, ...values })

describe('alerts', () => {
  it('describes every alert the database counts, with the same default notice', () => {
    const counted = [...migration.matchAll(/^ {2}SELECT '(\w+)'/gm)].map((match) => match[1])
    expect(ALERT_KINDS.map((k) => k.kind).sort()).toEqual(counted.sort())
    const defaults = [...migration.matchAll(/days ->> '(\w+)'\)::INT, (\d+)\)/g)].map(([, kind, days]) => [kind, Number(days)])
    expect(Object.fromEntries(defaults)).toEqual(
      Object.fromEntries(ALERT_KINDS.filter((k) => k.days).map((k) => [k.kind, k.days])),
    )
  })

  it('puts the most urgent first and links to the record when there is only one', () => {
    const alerts = describeAlerts([
      row('convocation', { count: 3, target: 'abc', days: 10 }),
      row('facture', { count: 2 }),
      row('unknown'),
      row('bpf', { target: '2026', days: 60 }),
    ])
    expect(alerts).toEqual([
      { label: '2 factures en retard de paiement', href: '/dashboard/paiements' },
      { label: '3 convocations à envoyer : la session commence sous 10 jours', href: '/dashboard/sessions/abc' },
      { label: 'Bilan pédagogique et financier 2026 à déclarer avant le 31 mai 2027', href: '/dashboard/bpf/2026' },
    ])
  })

  it('writes the email, or nothing without alert', () => {
    expect(buildDigest('Léa', [], 'https://site.test')).toBeNull()
    const one = buildDigest('<Léa>', [row('facture')], 'https://site.test')!
    expect(one.subject).toBe('Tadribe : 1 facture en retard de paiement')
    expect(one.html).toContain('&lt;Léa&gt;')
    expect(one.html).toContain('href="https://site.test/dashboard/paiements"')
    expect(buildDigest('Léa', [row('facture'), row('cv')], '')!.subject).toBe('Tadribe : 2 points à traiter')
  })
})
