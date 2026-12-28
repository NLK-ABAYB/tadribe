import { useMemo, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { pdf } from '@react-pdf/renderer'
import {
  Loader2,
  FileText,
  Download,
  CheckCircle2,
  ArrowLeft,
  Users,
  Clock,
  Euro,
  Target,
  Accessibility,
  GraduationCap,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'

import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { useAuthContext } from '@/features/auth/auth-context'
import { useOrganizationSettings } from '@/features/settings/hooks/use-settings'
import { toPDFOrgInfo, readOrgSettings } from '@/features/shared/pdf/org-info'
import { sha256Hex } from '@/features/audit/lib/sha256'
import { useSealDocument } from '@/features/audit/hooks/use-document-seal'
import {
  useBpfDeclaration,
  useBpfAggregates,
  useUpsertBpfDeclaration,
  useUpdateBpfDeclaration,
  type BpfAggregates,
} from '../hooks/use-bpf-declarations'
import { BPFCerfaPDF } from '../templates/BPFCerfaPDF'
import type { Enums } from '@/types/supabase'

type BpfStatus = Enums<'bpf_status'>

const STATUS_LABELS: Record<BpfStatus, string> = {
  pending: 'À préparer',
  draft: 'En cours',
  submitted: 'Déclaré',
  archived: 'Archivé',
}

const STATUS_VARIANT: Record<BpfStatus, 'default' | 'secondary' | 'success' | 'outline'> = {
  pending: 'secondary',
  draft: 'default',
  submitted: 'success',
  archived: 'outline',
}

const CATEGORY_LABELS: Record<string, string> = {
  af: 'Actions de formation',
  bc: 'Bilans de compétences',
  vae: 'Actions de VAE',
  cfa: 'Apprentissage',
}

function KpiCard({
  label,
  value,
  Icon,
}: {
  label: string
  value: string | number
  Icon: React.ComponentType<{ className?: string }>
}) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
          </div>
          <Icon className="h-8 w-8 text-muted-foreground opacity-50" />
        </div>
      </CardContent>
    </Card>
  )
}

export function BPFDetailPage() {
  const { year: yearParam } = useParams<{ year: string }>()
  const navigate = useNavigate()
  const year = yearParam ? parseInt(yearParam, 10) : null

  const { profile } = useAuthContext()
  const orgId = profile?.organization_id ?? null

  const { data: declaration, isLoading: isLoadingDecl } = useBpfDeclaration(year)
  const { data: aggregates, isLoading: isLoadingAgg, refetch } = useBpfAggregates(orgId, year)
  const { data: organization } = useOrganizationSettings(orgId)

  const upsertDecl = useUpsertBpfDeclaration()
  const updateDecl = useUpdateBpfDeclaration()
  const sealDocument = useSealDocument()

  const [notes, setNotes] = useState<string>('')
  const [generating, setGenerating] = useState(false)

  // Hydrate notes from the fetched declaration (one-shot on arrival).
  useMemo(() => {
    if (declaration?.notes != null) setNotes(declaration.notes)
  }, [declaration?.notes])

  const fmtEuros = (n: number) =>
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(n)
  const fmtNum = (n: number) => new Intl.NumberFormat('fr-FR').format(n)

  async function handleGeneratePDF() {
    if (!organization || !aggregates || !year || !declaration) return
    setGenerating(true)
    try {
      const orgInfo = toPDFOrgInfo(organization)
      const settings = readOrgSettings(organization.settings)

      const blob = await pdf(
        <BPFCerfaPDF
          data={{
            organization: orgInfo,
            year,
            aggregates,
            reference: `BPF-${year}`,
            legalMentions: settings.legal_mentions ?? null,
          }}
        />,
      ).toBlob()

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `BPF-${year}-${(organization.name ?? 'organisme').toLowerCase().replace(/\s+/g, '-')}.pdf`
      link.click()
      URL.revokeObjectURL(url)

      // Persist snapshot of aggregates + hash seal, fire-and-forget beyond the first await
      const fileHash = await sha256Hex(blob)

      await upsertDecl.mutateAsync({
        id: declaration.id,
        organization_id: declaration.organization_id,
        year: declaration.year,
        status: declaration.status === 'pending' ? 'draft' : declaration.status,
        aggregates: aggregates as unknown as import('@/types/supabase').Json,
        generated_at: new Date().toISOString(),
        pdf_hash: fileHash,
        notes,
      })

      sealDocument.mutate({
        organizationId: declaration.organization_id,
        documentType: 'bpf',
        documentId: declaration.id,
        blob,
      })

      toast.success('BPF généré et snapshot archivé')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la génération')
    } finally {
      setGenerating(false)
    }
  }

  async function handleMarkSubmitted() {
    if (!declaration) return
    await updateDecl.mutateAsync({
      id: declaration.id,
      status: 'submitted',
      submitted_at: new Date().toISOString(),
    })
    toast.success('BPF marqué comme déclaré')
  }

  async function handleSaveNotes() {
    if (!declaration) return
    await updateDecl.mutateAsync({ id: declaration.id, notes })
    toast.success('Notes sauvegardées')
  }

  if (!year || Number.isNaN(year)) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">Année invalide.</p>
        <Link to="/dashboard/bpf" className="mt-4 text-primary hover:underline">Retour</Link>
      </div>
    )
  }

  if (isLoadingDecl || isLoadingAgg) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!declaration) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">Déclaration {year} introuvable.</p>
        <Button onClick={() => navigate('/dashboard/bpf')} variant="outline" className="mt-4">
          Retour à la liste
        </Button>
      </div>
    )
  }

  const a = (aggregates ?? null) as BpfAggregates | null

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'BPF', href: '/dashboard/bpf' },
          { label: `${year}` },
        ]}
      />

      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link to="/dashboard/bpf" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">BPF {year}</h1>
            <Badge variant={STATUS_VARIANT[declaration.status]}>
              {STATUS_LABELS[declaration.status]}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            Cerfa 10443 — déclaration DGEFP à transmettre avant le 31 mai {year + 1}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Recalculer
          </Button>
          <Button onClick={handleGeneratePDF} disabled={generating || !a || !organization}>
            {generating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Générer le Cerfa
          </Button>
          {declaration.status !== 'submitted' && declaration.status !== 'archived' && (
            <Button variant="default" onClick={handleMarkSubmitted}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Marquer déclaré
            </Button>
          )}
        </div>
      </div>

      {!a ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Impossible de calculer les agrégats pour {year}.
          </CardContent>
        </Card>
      ) : (
        <>
          {/* KPIs principaux */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="CA formation HT" value={fmtEuros(Number(a.revenue.total_ht))} Icon={Euro} />
            <KpiCard label="Stagiaires distincts" value={fmtNum(a.stagiaires_total)} Icon={Users} />
            <KpiCard label="Heures-stagiaires" value={`${fmtNum(a.heures_stagiaires_total)} h`} Icon={Clock} />
            <KpiCard label="Sessions" value={fmtNum(a.sessions_count)} Icon={Target} />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <KpiCard label="Apprentis" value={fmtNum(a.apprentis_count)} Icon={GraduationCap} />
            <KpiCard label="Personnes en situation de handicap" value={fmtNum(a.psh_count)} Icon={Accessibility} />
            <KpiCard label="Factures émises" value={fmtNum(a.revenue.count_issued)} Icon={FileText} />
          </div>

          {/* Ventilation par type d'action */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ventilation par type d'action</CardTitle>
            </CardHeader>
            <CardContent>
              {a.by_category.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">
                  Aucune session enregistrée sur {year}.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Type</th>
                      <th className="pb-3 pr-4 font-medium text-right">Stagiaires</th>
                      <th className="pb-3 pr-4 font-medium text-right">Heures-stagiaires</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.by_category.map((row) => (
                      <tr key={row.category} className="border-b last:border-b-0">
                        <td className="py-3 pr-4">{CATEGORY_LABELS[row.category] ?? row.category}</td>
                        <td className="py-3 pr-4 text-right">{fmtNum(row.stagiaires)}</td>
                        <td className="py-3 pr-4 text-right">{fmtNum(Number(row.heures_stagiaires))} h</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 font-semibold">
                      <td className="pt-3 pr-4">Total</td>
                      <td className="pt-3 pr-4 text-right">{fmtNum(a.stagiaires_total)}</td>
                      <td className="pt-3 pr-4 text-right">{fmtNum(a.heures_stagiaires_total)} h</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>

          {/* Détail financier */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Bilan financier {year}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Chiffre d'affaires HT</span>
                <span className="font-semibold">{fmtEuros(Number(a.revenue.total_ht))}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Chiffre d'affaires TTC</span>
                <span>{fmtEuros(Number(a.revenue.total_ttc))}</span>
              </div>
              <div className="flex justify-between py-1 border-b">
                <span className="text-muted-foreground">Encaissé</span>
                <span>{fmtEuros(Number(a.revenue.amount_paid))}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Restant à encaisser</span>
                <span className="text-amber-700">
                  {fmtEuros(Math.max(0, Number(a.revenue.total_ttc) - Number(a.revenue.amount_paid)))}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Notes internes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="bpf-notes" className="sr-only">Notes</Label>
              <Textarea
                id="bpf-notes"
                placeholder="Points de vigilance, divergences avec la compta, pièces justificatives…"
                value={notes}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setNotes(e.target.value)}
                rows={4}
              />
              <Button variant="outline" size="sm" onClick={handleSaveNotes}>
                Sauvegarder les notes
              </Button>
            </CardContent>
          </Card>

          {declaration.pdf_hash && (
            <div className="rounded-md border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
              Dernier Cerfa généré{' '}
              {declaration.generated_at &&
                `le ${new Date(declaration.generated_at).toLocaleDateString('fr-FR')}`}{' '}
              — SHA-256 : <code className="font-mono">{declaration.pdf_hash.slice(0, 16)}…</code>
            </div>
          )}
        </>
      )}
    </div>
  )
}
