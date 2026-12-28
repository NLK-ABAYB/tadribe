import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Loader2, MessageSquareWarning, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select } from '@/components/ui/select'
import { COMPLAINT_SEVERITIES, COMPLAINT_STATUSES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { useAuthContext } from '@/features/auth/auth-context'
import { ComplaintForm, type ComplaintFormData } from '../components/ComplaintForm'
import { useComplaints, useCreateComplaint } from '../hooks/use-registers'
import { COMPLAINT_STATUS_VARIANT } from '../lib/status-variants'

export function ComplaintsPage() {
  const { profile } = useAuthContext()
  const navigate = useNavigate()
  const { data: complaints, isLoading, isError } = useComplaints()
  const createComplaint = useCreateComplaint()
  const [showForm, setShowForm] = useState(false)
  const [status, setStatus] = useState('')

  const filtered = complaints?.filter((c) => !status || c.status === status) ?? []

  async function handleCreate(data: ComplaintFormData) {
    if (!profile?.organization_id) return
    try {
      const complaint = await createComplaint.mutateAsync({
        ...data,
        complainant_name: data.complainant_name || null,
        organization_id: profile.organization_id,
      })
      toast.success(`Réclamation ${complaint.reference} enregistrée`)
      navigate(`/dashboard/reclamations/${complaint.id}`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La réclamation n’a pas été enregistrée')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Réclamations' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Réclamations</h1>
          <p className="text-muted-foreground">Le registre demandé par l’indicateur 31 de Qualiopi</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="mr-2 h-4 w-4" />
          Nouvelle réclamation
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nouvelle réclamation</CardTitle>
          </CardHeader>
          <CardContent>
            <ComplaintForm onSubmit={handleCreate} isSubmitting={createComplaint.isPending} />
          </CardContent>
        </Card>
      )}

      <Select
        aria-label="Filtrer par statut"
        className="sm:w-56"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        <option value="">Tous les statuts</option>
        {Object.entries(COMPLAINT_STATUSES).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </Select>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les réclamations.</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <MessageSquareWarning className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucune réclamation</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {status ? 'Aucune réclamation avec ce statut' : 'Notez ici chaque mécontentement reçu, même oral'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-sm">
                <th className="px-4 py-3 font-medium">Réclamation</th>
                <th className="px-4 py-3 font-medium">Reçue le</th>
                <th className="px-4 py-3 font-medium">Gravité</th>
                <th className="px-4 py-3 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link
                      to={`/dashboard/reclamations/${c.id}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      {c.subject}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {[c.reference, c.complainant_name].filter(Boolean).join(', ')}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{formatDay(c.created_at)}</td>
                  <td className="px-4 py-3 text-sm">{c.severity ? COMPLAINT_SEVERITIES[c.severity] : '—'}</td>
                  <td className="px-4 py-3">
                    {c.status && (
                      <Badge variant={COMPLAINT_STATUS_VARIANT[c.status]}>{COMPLAINT_STATUSES[c.status]}</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
