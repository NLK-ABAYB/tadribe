import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { ShieldCheck, ShieldAlert, ShieldQuestion, Upload, Loader2, Hash } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { sha256Hex } from '../lib/sha256'
import { verifyDocumentSeal } from '../hooks/use-document-seal'
import type { VerifyDocumentSealResponse } from '../lib/types'

const DOC_LABELS: Record<string, string> = {
  quote: 'Devis',
  invoice: 'Facture',
  convention: 'Convention de formation',
  certificate: 'Certificat de réalisation',
  attendance_sheet: 'Feuille d\'émargement',
  convocation: 'Convocation',
}

export function VerifySealPage() {
  const { token } = useParams<{ token: string }>()
  const [file, setFile] = useState<File | null>(null)
  const [hash, setHash] = useState<string | null>(null)
  const [result, setResult] = useState<VerifyDocumentSealResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f || !token) return
    setFile(f)
    setResult(null)
    setError(null)
    setLoading(true)
    try {
      const h = await sha256Hex(f)
      setHash(h)
      const res = await verifyDocumentSeal(token, h)
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de vérification')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-muted/30 flex items-center justify-center p-4">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight">Vérification d'authenticité</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Déposez le PDF reçu pour vérifier qu'il n'a pas été modifié depuis son émission.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Document à vérifier</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label
              htmlFor="file-upload"
              className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-8 cursor-pointer hover:bg-muted/50 transition-colors"
            >
              <Upload className="h-8 w-8 text-muted-foreground mb-2" />
              <span className="text-sm font-medium">
                {file ? file.name : 'Cliquez pour choisir un fichier'}
              </span>
              <span className="text-xs text-muted-foreground mt-1">
                PDF accepté, taille libre, rien n'est envoyé sur le serveur avant hashage.
              </span>
              <input
                id="file-upload"
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={onFileChange}
                disabled={loading}
              />
            </label>

            {hash && (
              <div className="rounded-md bg-muted p-3 text-xs font-mono flex items-start gap-2">
                <Hash className="h-3.5 w-3.5 mt-0.5 flex-shrink-0 text-muted-foreground" />
                <div className="break-all">
                  <div className="text-muted-foreground mb-0.5">SHA-256 du fichier</div>
                  <div>{hash}</div>
                </div>
              </div>
            )}

            {loading && (
              <div className="flex items-center justify-center py-4 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Calcul du hash et vérification…
              </div>
            )}

            {error && (
              <div className="rounded-md bg-destructive/10 text-destructive text-sm p-3">
                {error}
              </div>
            )}

            {result && <VerifyResult result={result} />}

            {file && !loading && (
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFile(null)
                    setHash(null)
                    setResult(null)
                    setError(null)
                  }}
                >
                  Réinitialiser
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Token de preuve : <code className="font-mono">{token}</code>
        </p>
      </div>
    </div>
  )
}

function VerifyResult({ result }: { result: VerifyDocumentSealResponse }) {
  if (result.verdict === 'match') {
    const date = result.sealed_at
      ? new Date(result.sealed_at).toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' })
      : null
    return (
      <div className="rounded-md border border-green-200 bg-green-50 p-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-6 w-6 text-green-700 flex-shrink-0" />
          <div>
            <p className="font-semibold text-green-900">Document authentique</p>
            <p className="text-sm text-green-800 mt-1">
              Le hash calculé correspond au sceau enregistré lors de l'émission.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {result.document_type && (
                <Badge variant="success">{DOC_LABELS[result.document_type] ?? result.document_type}</Badge>
              )}
              {date && <Badge variant="outline">Scellé le {date}</Badge>}
            </div>
          </div>
        </div>
      </div>
    )
  }
  if (result.verdict === 'hash_mismatch') {
    return (
      <div className="rounded-md border border-red-200 bg-red-50 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-6 w-6 text-red-700 flex-shrink-0" />
          <div>
            <p className="font-semibold text-red-900">Document modifié</p>
            <p className="text-sm text-red-800 mt-1">
              Le fichier déposé ne correspond pas au sceau d'origine : il a été modifié après l'émission.
            </p>
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
      <div className="flex items-start gap-3">
        <ShieldQuestion className="h-6 w-6 text-amber-700 flex-shrink-0" />
        <div>
          <p className="font-semibold text-amber-900">Token inconnu</p>
          <p className="text-sm text-amber-800 mt-1">
            Aucun sceau ne correspond à ce lien. Il a peut-être été copié avec une erreur, ou le document n'a jamais été scellé.
          </p>
        </div>
      </div>
    </div>
  )
}
