import { useState } from 'react'
import { Loader2, PenLine, CheckCircle2, AlertCircle, Clock } from 'lucide-react'
import { toast } from 'sonner'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { sha256Hex } from '@/features/audit/lib/sha256'
import {
  useSignatureRequestsForDocument,
  useCreateSignatureRequest,
  type Signatory,
} from '../hooks/use-signature-requests'
import type { Enums } from '@/types/supabase'

type SignatureStatus = Enums<'signature_status'>

const STATUS_CONFIG: Record<
  SignatureStatus,
  { label: string; variant: 'default' | 'secondary' | 'success' | 'destructive' | 'outline'; icon: typeof CheckCircle2 }
> = {
  draft: { label: 'Brouillon', variant: 'secondary', icon: Clock },
  pending: { label: 'En attente d\'envoi', variant: 'secondary', icon: Clock },
  in_progress: { label: 'En cours de signature', variant: 'default', icon: PenLine },
  signed: { label: 'Signé', variant: 'success', icon: CheckCircle2 },
  declined: { label: 'Refusé', variant: 'destructive', icon: AlertCircle },
  expired: { label: 'Expiré', variant: 'outline', icon: AlertCircle },
  error: { label: 'Erreur', variant: 'destructive', icon: AlertCircle },
}

interface SignatureRequestPanelProps {
  documentType: 'convention' | 'devis' | 'contrat' | 'reglement' | 'autre'
  documentId: string
  documentName: string
  /** Called to build the exact PDF bytes that will be signed. */
  buildPdfBlob: () => Promise<Blob>
  /** Pre-filled signatory shortcuts (company contacts, trainer, etc.). */
  suggestedSignatories?: Partial<Signatory>[]
}

export function SignatureRequestPanel({
  documentType,
  documentId,
  documentName,
  buildPdfBlob,
  suggestedSignatories = [],
}: SignatureRequestPanelProps) {
  const { profile } = useAuthContext()
  const { data: requests } = useSignatureRequestsForDocument(documentType, documentId)
  const createRequest = useCreateSignatureRequest()

  const [open, setOpen] = useState(false)
  const [signatories, setSignatories] = useState<Signatory[]>(
    suggestedSignatories.length > 0
      ? suggestedSignatories.map((s) => ({
          first_name: s.first_name ?? '',
          last_name: s.last_name ?? '',
          email: s.email ?? '',
          phone: s.phone ?? '',
          role: 'signer',
          status: 'pending',
          signed_at: null,
        }))
      : [{ first_name: '', last_name: '', email: '', role: 'signer', status: 'pending', signed_at: null }],
  )

  function updateSig(index: number, patch: Partial<Signatory>) {
    setSignatories((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)))
  }

  function addSignatory() {
    setSignatories((prev) => [
      ...prev,
      { first_name: '', last_name: '', email: '', role: 'signer', status: 'pending', signed_at: null },
    ])
  }

  function removeSignatory(index: number) {
    setSignatories((prev) => prev.filter((_, i) => i !== index))
  }

  async function handleCreate() {
    if (!profile?.organization_id) return
    const cleaned = signatories.filter((s) => s.email.trim() && s.last_name.trim())
    if (cleaned.length === 0) {
      toast.error('Au moins un signataire avec email et nom est requis')
      return
    }
    try {
      const blob = await buildPdfBlob()
      const docHash = await sha256Hex(blob)
      await createRequest.mutateAsync({
        organization_id: profile.organization_id,
        document_type: documentType,
        document_id: documentId,
        document_name: documentName,
        document_hash: docHash,
        provider: 'yousign',
        status: 'draft',
        signatories: cleaned as unknown as NonNullable<import('@/types/supabase').Json>,
        created_by: profile.id,
      })
      toast.success('Demande de signature enregistrée — le connecteur prendra le relais.')
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  const activeRequest = requests?.[0]
  const hasActiveRequest = activeRequest && !['signed', 'declined', 'expired', 'error'].includes(activeRequest.status)

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <PenLine className="h-4 w-4" />
          Signature électronique
        </CardTitle>
        {!open && !hasActiveRequest && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            Faire signer
          </Button>
        )}
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        {requests && requests.length > 0 && (
          <div className="space-y-2">
            {requests.map((req) => {
              const cfg = STATUS_CONFIG[req.status]
              const Icon = cfg.icon
              const signers = Array.isArray(req.signatories) ? (req.signatories as unknown as Signatory[]) : []
              return (
                <div key={req.id} className="rounded-md border p-3 text-sm">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={cfg.variant} className="gap-1.5">
                      <Icon className="h-3 w-3" />
                      {cfg.label}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      via {req.provider} ·{' '}
                      {req.created_at && new Date(req.created_at).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">
                    {signers.map((s, i) => (
                      <li key={i}>
                        {s.first_name} {s.last_name} ({s.email}) —{' '}
                        {s.signed_at ? `signé le ${new Date(s.signed_at).toLocaleDateString('fr-FR')}` : s.status ?? 'en attente'}
                      </li>
                    ))}
                  </ul>
                  {req.decline_reason && (
                    <p className="mt-2 text-xs text-destructive">Motif : {req.decline_reason}</p>
                  )}
                </div>
              )
            })}
          </div>
        )}

        {open && (
          <div className="space-y-3 border-t pt-3">
            <p className="text-xs text-muted-foreground">
              Ajoutez les signataires. Le CRM capturera un sceau SHA-256 du PDF exact envoyé au connecteur.
            </p>
            {signatories.map((s, i) => (
              <div key={i} className="grid gap-2 grid-cols-2 sm:grid-cols-5 items-end">
                <div className="space-y-1">
                  <Label htmlFor={`sig-fn-${i}`} className="text-xs">Prénom</Label>
                  <Input
                    id={`sig-fn-${i}`}
                    value={s.first_name}
                    onChange={(e) => updateSig(i, { first_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`sig-ln-${i}`} className="text-xs">Nom</Label>
                  <Input
                    id={`sig-ln-${i}`}
                    value={s.last_name}
                    onChange={(e) => updateSig(i, { last_name: e.target.value })}
                  />
                </div>
                <div className="space-y-1 col-span-2">
                  <Label htmlFor={`sig-em-${i}`} className="text-xs">Email</Label>
                  <Input
                    id={`sig-em-${i}`}
                    type="email"
                    value={s.email}
                    onChange={(e) => updateSig(i, { email: e.target.value })}
                  />
                </div>
                <div className="flex justify-end">
                  {signatories.length > 1 && (
                    <Button variant="ghost" size="sm" onClick={() => removeSignatory(i)}>
                      Retirer
                    </Button>
                  )}
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="sm" onClick={addSignatory}>
                + Ajouter un signataire
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
                <Button size="sm" onClick={handleCreate} disabled={createRequest.isPending}>
                  {createRequest.isPending && <Loader2 className="h-3 w-3 mr-2 animate-spin" />}
                  Créer la demande
                </Button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              La demande est stockée avec son hash de document. Un connecteur (YouSign, DocuSign)
              peut être branché côté edge function pour envoyer effectivement au signataire — sans clé
              API configurée, la demande reste au statut "brouillon" pour trace interne.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
