import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DocumentsCard } from '@/features/documents/components/DocumentsCard'
import { formatDay } from '@/lib/dates'
import { ExchangeForm } from './ExchangeForm'
import { PartnerForm } from './PartnerForm'
import {
  CONTRIBUTIONS, EXCHANGE_KINDS, PARTNER_KINDS, type PartnershipWithExchanges,
} from './use-partners'

export function PartnerRow({ partner, takenCompanies }: { partner: PartnershipWithExchanges; takenCompanies: string[] }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const exchanges = [...partner.partner_exchanges].sort((a, b) => b.held_on.localeCompare(a.held_on))
  const close = () => setEditing(null)

  return (
    <li>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-start gap-3 px-6 py-4 text-left hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{partner.name}</span>
            {!partner.is_active && <Badge variant="outline">Terminé</Badge>}
            {partner.is_active && !partner.signed_on && <Badge variant="warning">Sans convention</Badge>}
          </span>
          <span className="block text-sm text-muted-foreground">
            {PARTNER_KINDS[partner.kind as keyof typeof PARTNER_KINDS]}
            {exchanges.length > 0 ? `, dernier échange le ${formatDay(exchanges[0].held_on)}` : ', aucun échange noté'}
          </span>
        </span>
        <ChevronDown className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="space-y-6 px-6 pb-6 pt-4">
          {editing === 'partner' ? (
            <PartnerForm initial={partner} takenCompanies={takenCompanies} onDone={close} />
          ) : (
            <div className="space-y-3 text-sm">
              {partner.contributions.length > 0 && (
                <ul className="ml-4 list-disc">
                  {partner.contributions.map((c) => <li key={c}>{CONTRIBUTIONS[c as keyof typeof CONTRIBUTIONS]}</li>)}
                </ul>
              )}
              {partner.signed_on && <p>Convention signée le {formatDay(partner.signed_on)}</p>}
              {partner.notes && <p className="whitespace-pre-wrap">{partner.notes}</p>}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing('partner')}>Modifier</Button>
                {partner.company_id && (
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/dashboard/entreprises/${partner.company_id}`}>Fiche entreprise</Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          <section className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <h3 className="font-medium">Échanges</h3>
              {!editing && <Button size="sm" variant="outline" onClick={() => setEditing('new')}>Ajouter</Button>}
            </div>
            {editing === 'new' && <ExchangeForm partnership={partner} onDone={close} />}
            {exchanges.length === 0 && editing !== 'new' && (
              <p className="text-muted-foreground">Notez vos réunions et ce qu’elles changent dans vos formations.</p>
            )}
            <ul className="divide-y">
              {exchanges.map((exchange) => (
                <li key={exchange.id} className="py-3">
                  {editing === exchange.id ? (
                    <ExchangeForm partnership={partner} exchange={exchange} onDone={close} />
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <p className="font-medium">
                          {EXCHANGE_KINDS[exchange.kind as keyof typeof EXCHANGE_KINDS]} du {formatDay(exchange.held_on)}
                        </p>
                        <p className="whitespace-pre-wrap">{exchange.summary}</p>
                        {exchange.outcome && (
                          <p className="whitespace-pre-wrap text-muted-foreground">Suite donnée : {exchange.outcome}</p>
                        )}
                      </div>
                      {!editing && <Button size="sm" variant="ghost" onClick={() => setEditing(exchange.id)}>Modifier</Button>}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <DocumentsCard filter={{ partnership_id: partner.id }} defaultType="convention" hint="Convention de partenariat, comptes rendus signés. Visibles par l’équipe seulement." />
        </div>
      )}
    </li>
  )
}
