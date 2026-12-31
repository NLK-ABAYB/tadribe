import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDay } from '@/lib/dates'
import { DisabilityPartnerForm } from './DisabilityPartnerForm'
import { MISSIONS, SUGGESTED_PARTNERS, useDisabilityPartners, type DisabilityPartner } from './use-disability'

const LINK = 'text-primary underline underline-offset-4'

export function DisabilityPartnersCard({ canEdit }: { canEdit: boolean }) {
  const { data: partners, isLoading, isError } = useDisabilityPartners()
  const [draft, setDraft] = useState<{ initial: Partial<DisabilityPartner>; lookup?: string } | null>(null)
  const names = partners?.map((p) => p.name.toLowerCase()) ?? []
  const suggestions = partners ? SUGGESTED_PARTNERS.filter((s) => !names.some((n) => n.includes(s.name.toLowerCase()))) : []
  const close = () => setDraft(null)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-lg">Partenaires à solliciter</CardTitle>
        {canEdit && !draft && (
          <Button size="sm" variant="outline" onClick={() => setDraft({ initial: {} })}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {canEdit && !draft && suggestions.length > 0 && (
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">Ces acteurs sont attendus dans votre liste :</p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map(({ lookup, ...initial }) => (
                <Button key={initial.name} size="sm" variant="outline" onClick={() => setDraft({ initial, lookup })}>
                  <Plus className="mr-2 h-4 w-4" />
                  {initial.name}
                </Button>
              ))}
            </div>
          </div>
        )}
        {draft && !draft.initial.id && <DisabilityPartnerForm initial={draft.initial} lookup={draft.lookup} onDone={close} />}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les partenaires.</p>
        ) : !partners?.length ? (
          <p className="text-sm text-muted-foreground">Aucun partenaire enregistré.</p>
        ) : (
          <ul className="divide-y text-sm">
            {partners.map((partner) => (
              <li key={partner.id} className="py-4 first:pt-0 last:pb-0">
                {draft?.initial.id === partner.id ? (
                  <DisabilityPartnerForm initial={partner} onDone={close} />
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <p className="flex flex-wrap items-center gap-2 font-medium">
                        {partner.name}
                        {!partner.is_active && <Badge variant="outline">Plus mobilisable</Badge>}
                      </p>
                      {partner.missions.length > 0 && (
                        <p className="text-muted-foreground">
                          {partner.missions.map((m) => MISSIONS[m as keyof typeof MISSIONS]).join(', ')}
                        </p>
                      )}
                      <p className="flex flex-wrap gap-x-4 gap-y-1 break-all">
                        {partner.contact_name && <span>{partner.contact_name}</span>}
                        {partner.phone && <a className={LINK} href={`tel:${partner.phone.replace(/[^\d+]/g, '')}`}>{partner.phone}</a>}
                        {partner.email && <a className={LINK} href={`mailto:${partner.email}`}>{partner.email}</a>}
                        {partner.website && <a className={LINK} href={partner.website} target="_blank" rel="noreferrer">Site internet</a>}
                      </p>
                      {partner.notes && <p className="whitespace-pre-wrap">{partner.notes}</p>}
                      <p className="text-xs text-muted-foreground">Vérifié le {formatDay(partner.checked_on)}</p>
                    </div>
                    {canEdit && !draft && (
                      <Button size="sm" variant="ghost" onClick={() => setDraft({ initial: partner })}>Modifier</Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
