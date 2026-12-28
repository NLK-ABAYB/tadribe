import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Plus, FileText, CheckCircle2, Clock, Archive } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useAuthContext } from '@/features/auth/auth-context'
import { useBpfDeclarations, useUpsertBpfDeclaration } from '../hooks/use-bpf-declarations'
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

const STATUS_ICON: Record<BpfStatus, React.ComponentType<{ className?: string }>> = {
  pending: Clock,
  draft: FileText,
  submitted: CheckCircle2,
  archived: Archive,
}

export function BPFListPage() {
  const { profile } = useAuthContext()
  const { data: declarations, isLoading } = useBpfDeclarations()
  const upsertDeclaration = useUpsertBpfDeclaration()
  const [creating, setCreating] = useState(false)

  const currentYear = new Date().getUTCFullYear()
  // The declaration is due for the previous calendar year, due before May 31.
  const defaultYear = currentYear - 1

  async function handleCreateYear(year: number) {
    if (!profile?.organization_id) return
    setCreating(true)
    try {
      await upsertDeclaration.mutateAsync({
        organization_id: profile.organization_id,
        year,
        status: 'pending',
        created_by: profile.id,
      })
      toast.success(`Déclaration ${year} créée`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Erreur')
    } finally {
      setCreating(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (profile?.role !== 'admin_of' && profile?.role !== 'gestionnaire') {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <FileText className="h-12 w-12 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Accès réservé aux administrateurs.</p>
      </div>
    )
  }

  const rows = declarations ?? []
  const existingYears = new Set(rows.map((d) => d.year))
  const canCreateDefault = !existingYears.has(defaultYear)

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'BPF' }]} />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bilan Pédagogique et Financier</h1>
          <p className="text-muted-foreground mt-1">
            Déclaration Cerfa 10443 à transmettre à la DGEFP avant le 31 mai de chaque année.
          </p>
        </div>
        {canCreateDefault && (
          <Button onClick={() => handleCreateYear(defaultYear)} disabled={creating}>
            <Plus className="h-4 w-4 mr-2" />
            Nouveau BPF {defaultYear}
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-8 w-8 text-muted-foreground mx-auto" />
            <p className="mt-3 text-sm text-muted-foreground">
              Aucune déclaration enregistrée. Créez le BPF {defaultYear} pour commencer.
            </p>
            {canCreateDefault && (
              <Button className="mt-4" onClick={() => handleCreateYear(defaultYear)} disabled={creating}>
                <Plus className="h-4 w-4 mr-2" />
                Créer la déclaration {defaultYear}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Année</th>
                  <th className="pb-3 pr-4 font-medium">Statut</th>
                  <th className="pb-3 pr-4 font-medium">Généré</th>
                  <th className="pb-3 pr-4 font-medium">Déclaré</th>
                  <th className="pb-3 pr-4 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => {
                  const Icon = STATUS_ICON[d.status]
                  return (
                    <tr key={d.id} className="border-b last:border-b-0 hover:bg-muted/50">
                      <td className="py-3 pr-4 font-medium">{d.year}</td>
                      <td className="py-3 pr-4">
                        <Badge variant={STATUS_VARIANT[d.status]} className="gap-1.5">
                          <Icon className="h-3 w-3" />
                          {STATUS_LABELS[d.status]}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {d.generated_at
                          ? new Date(d.generated_at).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {d.submitted_at
                          ? new Date(d.submitted_at).toLocaleDateString('fr-FR')
                          : '—'}
                      </td>
                      <td className="py-3 pr-4 text-right">
                        <Link to={`/dashboard/bpf/${d.year}`}>
                          <Button variant="outline" size="sm">Ouvrir</Button>
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      <div className="text-xs text-muted-foreground border-t pt-4">
        <p>
          <span className="font-semibold">Rappel légal :</span> conformément à l'article L.6352-11 du Code du travail,
          tout organisme de formation doit transmettre son BPF à la DGEFP avant le 31 mai suivant l'exercice civil.
          La non-transmission peut entraîner la caducité du Numéro de Déclaration d'Activité.
        </p>
      </div>
    </div>
  )
}
