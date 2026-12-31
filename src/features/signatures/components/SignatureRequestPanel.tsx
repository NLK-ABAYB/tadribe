import { useState } from 'react'
import { AlertCircle, CheckCircle2, Clock, Download, Loader2, PenLine, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { useContacts } from '@/features/commercial/hooks/use-contacts'
import { downloadDocument } from '@/features/documents/hooks/use-documents'
import {
  OPEN_STATUSES,
  useSendForSignature,
  useSignatureRequests,
  useUpdateSignature,
  type Signatory,
  type SignableType,
  type SignatureRequest,
  type SignatureStatus,
} from '../hooks/use-signature-requests'

const STATUS_CONFIG: Record<
  SignatureStatus,
  { label: string; variant: 'default' | 'secondary' | 'success' | 'destructive' | 'outline'; icon: typeof CheckCircle2 }
> = {
  draft: { label: 'Envoi interrompu', variant: 'secondary', icon: Clock },
  pending: { label: 'En attente de signature', variant: 'secondary', icon: Clock },
  in_progress: { label: 'En cours de signature', variant: 'default', icon: PenLine },
  signed: { label: 'Signé', variant: 'success', icon: CheckCircle2 },
  declined: { label: 'Refusé', variant: 'destructive', icon: AlertCircle },
  expired: { label: 'Expiré ou annulé', variant: 'outline', icon: AlertCircle },
  error: { label: 'Envoi refusé', variant: 'destructive', icon: AlertCircle },
}

type Person = Pick<Signatory, 'first_name' | 'last_name' | 'email'>
const EMPTY: Person = { first_name: '', last_name: '', email: '' }
const isComplete = (p: Person) => p.last_name.trim() !== '' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())
const errorText = (error: unknown) => (error instanceof Error ? error.message : 'Erreur')

interface SignatureRequestPanelProps {
  documentType: SignableType
  documentId: string
  documentName: string
  /** Missing for an individual. */
  companyId?: string
  buildPdfBlob: () => Promise<Blob>
  /** Contact already chosen on the document. */
  defaultClient?: { first_name: string; last_name: string; email: string | null } | null
}

export function SignatureRequestPanel(props: SignatureRequestPanelProps) {
  const { data: requests } = useSignatureRequests(props.documentType, props.documentId)
  const [open, setOpen] = useState(false)
  const latest = requests?.[0]
  const blocked = !!latest && (OPEN_STATUSES.includes(latest.status) || latest.status === 'signed')

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <PenLine className="h-4 w-4" />
          Signature électronique
        </CardTitle>
        {!open && requests && !blocked && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Faire signer
          </Button>
        )}
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        {requests?.length === 0 && !open && (
          <p className="text-sm text-muted-foreground">
            Le signataire reçoit un email de Docusign. Le document signé est ensuite classé dans vos documents.
          </p>
        )}
        {requests?.map((request) => (
          <RequestRow key={request.id} request={request} />
        ))}
        {open && !blocked && <SignatureForm {...props} onClose={() => setOpen(false)} />}
      </CardContent>
    </Card>
  )
}

function RequestRow({ request }: { request: SignatureRequest }) {
  const update = useUpdateSignature()
  const { label, variant, icon: Icon } = STATUS_CONFIG[request.status]
  const signatories = Array.isArray(request.signatories) ? (request.signatories as unknown as Signatory[]) : []
  const isOpen = OPEN_STATUSES.includes(request.status)

  async function run(action: 'sync' | 'cancel') {
    if (action === 'cancel' && !window.confirm('Annuler cette demande de signature ? Le signataire sera prévenu.')) return
    try {
      const status = await update.mutateAsync({ id: request.id, action })
      toast.success(STATUS_CONFIG[status].label)
    } catch (error) {
      toast.error(errorText(error))
    }
  }

  async function handleDownload() {
    try {
      await downloadDocument({ title: `${request.document_name} (signé)`, file_url: request.signed_pdf_url! })
    } catch (error) {
      toast.error(errorText(error))
    }
  }

  return (
    <div className="rounded-md border p-3 text-sm">
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant={variant} className="gap-1.5">
          <Icon className="h-3 w-3" />
          {label}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Demande du {request.created_at && new Date(request.created_at).toLocaleDateString('fr-FR')}
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          {isOpen && (
            <>
              <Button size="sm" variant="ghost" onClick={() => run('sync')} disabled={update.isPending}>
                <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${update.isPending ? 'animate-spin' : ''}`} />
                Actualiser
              </Button>
              <Button size="sm" variant="ghost" onClick={() => run('cancel')} disabled={update.isPending}>
                Annuler la demande
              </Button>
            </>
          )}
          {request.signed_pdf_url && (
            <Button size="sm" variant="outline" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5 mr-1.5" />
              Document signé
            </Button>
          )}
        </div>
      </div>
      <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
        {signatories.map((s, i) => (
          <li key={i}>
            {s.first_name} {s.last_name} ({s.email}) :{' '}
            {s.status === 'signed'
              ? `signé${s.signed_at ? ` le ${new Date(s.signed_at).toLocaleDateString('fr-FR')}` : ''}`
              : s.status === 'declined'
                ? 'a refusé'
                : 'pas encore signé'}
          </li>
        ))}
      </ul>
      {request.decline_reason && <p className="mt-2 text-xs text-destructive">Motif : {request.decline_reason}</p>}
    </div>
  )
}

function SignatureForm({
  documentType,
  documentId,
  documentName,
  companyId,
  buildPdfBlob,
  defaultClient,
  onClose,
}: SignatureRequestPanelProps & { onClose: () => void }) {
  const { profile } = useAuthContext()
  const send = useSendForSignature()
  const [isBuilding, setIsBuilding] = useState(false)
  const [client, setClient] = useState<Person>(
    defaultClient ? { ...defaultClient, email: defaultClient.email ?? '' } : EMPTY,
  )
  const [organisme, setOrganisme] = useState<Person>({
    first_name: profile?.first_name ?? '',
    last_name: profile?.last_name ?? '',
    email: profile?.email ?? '',
  })
  // Only a quote is signed by the client alone.
  const both = documentType !== 'devis'
  const isBusy = isBuilding || send.isPending

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!isComplete(client) || (both && !isComplete(organisme))) {
      toast.error('Indiquez le nom et l’email de chaque signataire')
      return
    }
    setIsBuilding(true)
    try {
      const pdf = await buildPdfBlob()
      await send.mutateAsync({
        documentType,
        documentId,
        documentName,
        pdf,
        signatories: [
          { ...client, party: 'client' },
          ...(both ? [{ ...organisme, party: 'organisme' as const }] : []),
        ],
      })
      toast.success('Document envoyé pour signature')
      onClose()
    } catch (error) {
      toast.error(errorText(error))
    } finally {
      setIsBuilding(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 border-t pt-3">
      {companyId && <ContactPicker companyId={companyId} client={client} onChange={setClient} />}
      <PersonFields id="client" legend="Signataire pour le client" person={client} onChange={setClient} />
      {both && (
        <PersonFields
          id="organisme"
          legend="Signataire pour votre organisme (après le client)"
          person={organisme}
          onChange={setOrganisme}
        />
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>Annuler</Button>
        <Button type="submit" size="sm" disabled={isBusy}>
          {isBusy && <Loader2 className="h-3 w-3 mr-2 animate-spin" />}
          Envoyer pour signature
        </Button>
      </div>
    </form>
  )
}

function ContactPicker({ companyId, client, onChange }: {
  companyId: string
  client: Person
  onChange: (person: Person) => void
}) {
  const { data: contacts } = useContacts(companyId)
  const reachable = (contacts ?? []).filter((c) => c.email)
  if (reachable.length === 0) return null
  return (
    <div className="space-y-1">
      <Label htmlFor="sig-contact" className="text-xs">Contact de l’entreprise</Label>
      <Select
        id="sig-contact"
        value={reachable.find((c) => c.email === client.email)?.id ?? ''}
        onChange={(e) => {
          const contact = reachable.find((c) => c.id === e.target.value)
          onChange(
            contact
              ? { first_name: contact.first_name, last_name: contact.last_name, email: contact.email ?? '' }
              : EMPTY,
          )
        }}
      >
        <option value="">Autre personne</option>
        {reachable.map((c) => (
          <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
        ))}
      </Select>
    </div>
  )
}

function PersonFields({ id, legend, person, onChange }: {
  id: string
  legend: string
  person: Person
  onChange: (person: Person) => void
}) {
  const field = (key: keyof Person, label: string, type = 'text', className = '') => (
    <div className={`space-y-1 ${className}`}>
      <Label htmlFor={`sig-${id}-${key}`} className="text-xs">{label}</Label>
      <Input
        id={`sig-${id}-${key}`}
        type={type}
        value={person[key]}
        onChange={(e) => onChange({ ...person, [key]: e.target.value })}
      />
    </div>
  )
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="grid gap-2 grid-cols-2 sm:grid-cols-4">
        {field('first_name', 'Prénom')}
        {field('last_name', 'Nom')}
        {field('email', 'Email', 'email', 'col-span-2')}
      </div>
    </fieldset>
  )
}
