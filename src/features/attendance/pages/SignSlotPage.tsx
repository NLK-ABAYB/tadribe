import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2, CheckCircle2, Clock, ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { LegalLinks } from '@/features/legal/LegalLinks'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { SignatureCanvas } from '../components/SignatureCanvas'
import { isValidToken } from '../lib/qr'
import {
  useSlotSigningInfo,
  useClaimSlotSignature,
  type SlotSigningEnrollment,
} from '../hooks/use-slot-signing'

const PERIOD_LABELS: Record<string, string> = {
  matin: 'Matin',
  apres_midi: 'Après-midi',
  journee: 'Journée entière',
}

export function SignSlotPage() {
  const { token = '' } = useParams<{ token: string }>()
  const tokenValid = isValidToken(token)
  const { data, isLoading, refetch } = useSlotSigningInfo(tokenValid ? token : null)
  const claim = useClaimSlotSignature()

  const [picked, setPicked] = useState<SlotSigningEnrollment | null>(null)
  const [done, setDone] = useState(false)

  async function handleSign(signatureData: string) {
    if (!picked) return
    try {
      await claim.mutateAsync({
        token,
        enrollmentId: picked.id,
        signatureData,
      })
      setDone(true)
      refetch()
      toast.success('Émargement enregistré')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  if (!tokenValid) {
    return (
      <PublicShell>
        <ErrorCard>Lien invalide. Scannez le QR code affiché par votre formateur.</ErrorCard>
      </PublicShell>
    )
  }

  if (isLoading) {
    return (
      <PublicShell>
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </PublicShell>
    )
  }

  if (!data) {
    return (
      <PublicShell>
        <ErrorCard>
          Le lien a expiré ou la session n'est plus active. Demandez un nouveau QR au formateur.
        </ErrorCard>
      </PublicShell>
    )
  }

  const slotDate = new Date(data.slot.slot_date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const periodLabel = data.slot.period ? PERIOD_LABELS[data.slot.period] : ''

  if (done) {
    return (
      <PublicShell>
        <Card className="border-green-200">
          <CardContent className="py-10 text-center">
            <CheckCircle2 className="h-12 w-12 text-green-600 mx-auto" />
            <h2 className="text-xl font-semibold mt-4">Émargement enregistré</h2>
            <p className="text-sm text-muted-foreground mt-2">
              Merci {picked?.first_name} {picked?.last_name} — votre présence a bien été prise en compte.
            </p>
            <Button
              variant="outline"
              className="mt-6"
              onClick={() => {
                setPicked(null)
                setDone(false)
              }}
            >
              <ChevronLeft className="h-4 w-4 mr-2" />
              Retour à la liste
            </Button>
          </CardContent>
        </Card>
      </PublicShell>
    )
  }

  if (picked) {
    return (
      <PublicShell title={`Signer — ${picked.first_name} ${picked.last_name}`}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Signez dans le cadre ci-dessous</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <SignatureCanvas onSave={handleSign} />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setPicked(null)} disabled={claim.isPending}>
                  <ChevronLeft className="h-4 w-4 mr-2" />
                  Retour
                </Button>
                {claim.isPending && (
                  <span className="text-sm text-muted-foreground inline-flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enregistrement…
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </PublicShell>
    )
  }

  return (
    <PublicShell>
      <Card>
        <CardHeader className="pb-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
            {data.organization.name}
          </p>
          <CardTitle className="text-xl mt-1">{data.formation.title}</CardTitle>
          <p className="text-sm text-muted-foreground flex items-center gap-2">
            <Clock className="h-4 w-4" />
            {slotDate} · {data.slot.start_time?.slice(0, 5)} – {data.slot.end_time?.slice(0, 5)}
            {periodLabel && ` · ${periodLabel}`}
          </p>
          {data.slot.topic && (
            <p className="text-sm text-muted-foreground mt-1">{data.slot.topic}</p>
          )}
        </CardHeader>
        <CardContent>
          <h2 className="text-sm font-semibold mb-3">Sélectionnez votre nom :</h2>
          {data.enrollments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              Aucun stagiaire inscrit sur cette session.
            </p>
          ) : (
            <ul className="divide-y">
              {data.enrollments.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    disabled={e.already_signed}
                    onClick={() => setPicked(e)}
                    className="w-full flex items-center justify-between py-3 px-2 text-left hover:bg-muted disabled:opacity-60 disabled:cursor-not-allowed rounded-md"
                  >
                    <span className="text-sm">
                      {e.first_name} {e.last_name}
                    </span>
                    {e.already_signed ? (
                      <Badge variant="success" className="gap-1 text-[10px]">
                        <CheckCircle2 className="h-3 w-3" />
                        Signé
                      </Badge>
                    ) : (
                      <span className="text-xs text-primary font-medium">Signer →</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </PublicShell>
  )
}

function PublicShell({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {title && <h1 className="text-xl font-semibold text-center">{title}</h1>}
        {children}
        <p className="text-center text-xs text-muted-foreground">
          Émargement électronique Qualiopi — Indicateur 12
        </p>
        <LegalLinks className="justify-center text-xs" />
      </div>
    </div>
  )
}

function ErrorCard({ children }: { children: React.ReactNode }) {
  return (
    <Card className="border-red-200">
      <CardContent className="py-8 text-center text-sm text-muted-foreground">{children}</CardContent>
    </Card>
  )
}
