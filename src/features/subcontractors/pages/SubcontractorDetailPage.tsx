import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Loader2, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DocumentsCard } from '@/features/documents/components/DocumentsCard'
import { formatDay, toIsoDay } from '@/lib/dates'
import { EvaluationsCard } from '../components/EvaluationsCard'
import { SubcontractorForm, type SubcontractorValues } from '../components/SubcontractorForm'
import { useSubcontractor, useUpdateSubcontractor } from '../hooks/use-subcontractors'
import { missingItems } from '../lib/subcontractors'

export function SubcontractorDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: subcontractor, isLoading, isError } = useSubcontractor(id)
  const updateSubcontractor = useUpdateSubcontractor()
  const [editing, setEditing] = useState(false)

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (isError) return <p className="py-12 text-center text-destructive">Impossible de charger ce sous-traitant.</p>
  if (!subcontractor) return <p className="py-12 text-center text-muted-foreground">Sous-traitant introuvable</p>

  const missing = subcontractor.is_active ? missingItems(subcontractor, toIsoDay(new Date())) : []
  const details = [
    ['SIRET', subcontractor.siret],
    ['Interlocuteur', subcontractor.contact_name],
    ['Email', subcontractor.contact_email],
    ['Téléphone', subcontractor.contact_phone],
    [
      'Contrat',
      subcontractor.contract_start &&
        `Depuis le ${formatDay(subcontractor.contract_start)}${subcontractor.contract_end ? `, jusqu’au ${formatDay(subcontractor.contract_end)}` : ''}`,
    ],
    ['Charte qualité', subcontractor.has_quality_charter ? 'Signée' : 'Non signée'],
    ['Domaines', subcontractor.specialties?.join(', ')],
    ['Notes', subcontractor.notes],
  ] as const

  async function handleUpdate(values: SubcontractorValues) {
    try {
      await updateSubcontractor.mutateAsync({ id: subcontractor!.id, ...values })
      toast.success('Sous-traitant mis à jour')
      setEditing(false)
    } catch {
      toast.error('La modification n’a pas été enregistrée')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Sous-traitants', href: '/dashboard/sous-traitants' }, { label: subcontractor.name }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">{subcontractor.name}</h1>
          <div className="flex flex-wrap gap-2">
            {!subcontractor.is_active && <Badge variant="outline">Collaboration terminée</Badge>}
            {missing.map((item) => <Badge key={item} variant="warning">{item}</Badge>)}
          </div>
        </div>
        {!editing && (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Modifier
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations</CardTitle>
        </CardHeader>
        <CardContent>
          {editing ? (
            <SubcontractorForm
              subcontractor={subcontractor}
              onSubmit={handleUpdate}
              onCancel={() => setEditing(false)}
              isSubmitting={updateSubcontractor.isPending}
            />
          ) : (
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="whitespace-pre-wrap break-words">{value || '—'}</dd>
                </div>
              ))}
            </dl>
          )}
        </CardContent>
      </Card>

      <EvaluationsCard subcontractorId={subcontractor.id} />
      <DocumentsCard
        filter={{ subcontractor_id: subcontractor.id }}
        defaultType="contrat_sous_traitance"
        hint="Contrat et charte signés, visibles par votre équipe seulement."
      />
    </div>
  )
}
