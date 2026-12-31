import { useState } from 'react'
import { Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { useDisabilityPartners } from '@/features/disability/use-disability'
import { ADAPTATION_TYPES } from '@/lib/constants'
import { formatDay, toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useAdaptations, useSaveAdaptation } from '../hooks/use-adaptations'

type Adaptation = Tables<'individual_adaptations'>

const typeLabel = (type: string) => ADAPTATION_TYPES[type as keyof typeof ADAPTATION_TYPES] ?? type

export function AdaptationsCard({ enrollmentId }: { enrollmentId: string }) {
  const { profile, role } = useAuthContext()
  const { data: adaptations, isLoading, isError } = useAdaptations(enrollmentId)
  const { data: partners } = useDisabilityPartners()
  const saveAdaptation = useSaveAdaptation()
  const [adding, setAdding] = useState(false)

  async function save(changes: Pick<Adaptation, 'adaptation_type' | 'description' | 'implemented_at'> & Partial<Adaptation>) {
    try {
      await saveAdaptation.mutateAsync({
        ...changes,
        enrollment_id: enrollmentId,
        implemented_by: changes.implemented_at ? profile?.id ?? null : null,
      })
      toast.success('Adaptation enregistrée')
      setAdding(false)
    } catch {
      toast.error('L’adaptation n’a pas été enregistrée')
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const description = String(values.get('description')).trim()
    if (!description) return
    void save({
      adaptation_type: String(values.get('adaptation_type')),
      description,
      implemented_at: String(values.get('implemented_at')) || null,
      disability_partner_id: String(values.get('disability_partner_id') ?? '') || null,
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
        <CardTitle className="text-base">Adaptations individuelles (Ind. 10)</CardTitle>
        {role.isStaff && !adding && (
          <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Ajouter
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {adding && (
          <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border bg-muted/30 p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="adaptation-type">Type</Label>
                <Select id="adaptation-type" name="adaptation_type">
                  {Object.entries(ADAPTATION_TYPES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="adaptation-date">Mise en place le</Label>
                <Input id="adaptation-date" name="implemented_at" type="date" max={toIsoDay(new Date())} />
                <p className="text-xs text-muted-foreground">Laissez vide si elle reste à faire.</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adaptation-description">Ce qui change pour ce bénéficiaire *</Label>
              <Textarea id="adaptation-description" name="description" required />
              <p className="text-xs text-muted-foreground">Lisible par votre équipe et le formateur de la session, pas par l’entreprise.</p>
            </div>
            {partners?.some((p) => p.is_active) && (
              <div className="space-y-2">
                <Label htmlFor="adaptation-partner">Avec l’aide d’un partenaire handicap</Label>
                <Select id="adaptation-partner" name="disability_partner_id">
                  <option value="">Non</option>
                  {partners.filter((p) => p.is_active).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm" disabled={saveAdaptation.isPending}>
                {saveAdaptation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Enregistrer
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setAdding(false)}>Annuler</Button>
            </div>
          </form>
        )}
        {isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : isError ? (
          <p className="text-sm text-destructive">Impossible de charger les adaptations.</p>
        ) : !adaptations?.length ? (
          <p className="text-sm text-muted-foreground">Aucune adaptation prévue pour ce parcours.</p>
        ) : (
          <ul className="divide-y text-sm">
            {adaptations.map(({ disability_partners: partner, ...adaptation }) => (
              <li key={adaptation.id} className="flex flex-wrap items-start justify-between gap-2 py-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="font-medium">{typeLabel(adaptation.adaptation_type)}</p>
                  <p className="whitespace-pre-wrap text-muted-foreground">{adaptation.description}</p>
                  {partner && (
                    <p className="text-muted-foreground">Avec l’aide de {partner.name}</p>
                  )}
                </div>
                {adaptation.implemented_at ? (
                  <Badge variant="success">En place le {formatDay(adaptation.implemented_at)}</Badge>
                ) : role.isStaff ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={saveAdaptation.isPending}
                    onClick={() => save({ ...adaptation, implemented_at: toIsoDay(new Date()) })}
                  >
                    Marquer en place
                  </Button>
                ) : (
                  <Badge variant="outline">À mettre en place</Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
