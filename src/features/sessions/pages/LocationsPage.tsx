import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Accessibility, Loader2, MapPin, Plus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import { AccessibilityForm } from '@/features/disability/AccessibilityForm'
import { ACCESSIBILITY_POINTS, readChecks, summarize } from '@/features/disability/accessibility'
import { formatDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { useCreateLocation, useLocations, useUpdateLocation } from '../hooks/use-locations'

type Location = Tables<'locations'>

interface LocationFormData {
  name: string
  street: string
  postal_code: string
  city: string
  capacity: string
  equipment: string
  notes: string
  is_erp: boolean
  is_active: boolean
}

function addressOf(location: Location | undefined) {
  const address = location?.address
  const fields = address && typeof address === 'object' && !Array.isArray(address) ? address : {}
  const read = (key: string) => (typeof fields[key] === 'string' ? (fields[key] as string) : '')
  return { street: read('street'), postal_code: read('postal_code'), city: read('city') }
}

export function LocationsPage() {
  const { profile } = useAuthContext()
  const { data: locations, isLoading, isError } = useLocations()
  const createLocation = useCreateLocation()
  const updateLocation = useUpdateLocation()
  const [editing, setEditing] = useState<Location | 'new' | null>(null)
  const [checking, setChecking] = useState<Location | null>(null)

  function open(next: Location | 'new' | null, check: Location | null) {
    setEditing(next)
    setChecking(check)
    if (next || check) window.scrollTo({ top: 0 })
  }

  async function handleSubmit(data: LocationFormData) {
    if (!profile?.organization_id) return
    const { street, postal_code, city, capacity, equipment, ...rest } = data
    const values = {
      ...rest,
      name: data.name.trim(),
      notes: data.notes.trim() || null,
      address: { street, postal_code, city },
      capacity: capacity ? Number(capacity) : null,
      equipment: equipment.split(',').map((item) => item.trim()).filter(Boolean),
    }
    try {
      if (editing === 'new') {
        await createLocation.mutateAsync({ ...values, organization_id: profile.organization_id })
      } else if (editing) {
        await updateLocation.mutateAsync({ id: editing.id, ...values })
      }
      toast.success('Lieu enregistré')
      setEditing(null)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le lieu n’a pas été enregistré')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Lieux' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Lieux</h1>
          <p className="text-muted-foreground">Vos salles, leur capacité et leur accessibilité</p>
        </div>
        <Button onClick={() => open('new', null)}>
          <Plus className="mr-2 h-4 w-4" />
          Nouveau lieu
        </Button>
      </div>

      {editing && (
        <Card>
          <CardHeader>
            <CardTitle>{editing === 'new' ? 'Nouveau lieu' : editing.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <LocationForm
              key={editing === 'new' ? 'new' : editing.id}
              location={editing === 'new' ? undefined : editing}
              onSubmit={handleSubmit}
              onCancel={() => setEditing(null)}
              isSubmitting={createLocation.isPending || updateLocation.isPending}
            />
          </CardContent>
        </Card>
      )}

      {checking && (
        <Card>
          <CardHeader>
            <CardTitle>Accessibilité : {checking.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <AccessibilityForm key={checking.id} location={checking} onDone={() => setChecking(null)} />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les lieux.</p>
      ) : !locations?.length ? (
        !editing && (
          <div className="flex flex-col items-center py-12 text-center">
            <MapPin className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Aucun lieu</h2>
            <p className="mt-1 text-sm text-muted-foreground">Ajoutez vos salles pour les choisir dans vos sessions</p>
          </div>
        )
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {locations.map((location) => {
            const { street, postal_code, city } = addressOf(location)
            const { label, problems } = summarize(readChecks(location.accessibility_checks))
            return (
              <Card key={location.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base">{location.name}</CardTitle>
                    {location.is_active === false && <Badge variant="outline">Inactif</Badge>}
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  {(street || city) && <p>{[street, `${postal_code} ${city}`.trim()].filter(Boolean).join(', ')}</p>}
                  {location.capacity !== null && (
                    <p className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      {location.capacity} places
                    </p>
                  )}
                  <p className="flex items-center gap-2">
                    <Accessibility className="h-4 w-4" />
                    {label}
                  </p>
                  {problems.length > 0 && (
                    <ul className="ml-10 list-disc">
                      {problems.map((point) => <li key={point}>{ACCESSIBILITY_POINTS[point]}</li>)}
                    </ul>
                  )}
                  {location.accessibility_plan && <p>Prévu : {location.accessibility_plan}</p>}
                  {location.accessibility_checked_on && <p>Contrôlé le {formatDay(location.accessibility_checked_on)}</p>}
                  {location.equipment && location.equipment.length > 0 && <p>{location.equipment.join(', ')}</p>}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button variant="outline" size="sm" onClick={() => open(location, null)}>
                      Modifier
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => open(null, location)}>
                      Contrôler l’accessibilité
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

interface LocationFormProps {
  location?: Location
  onSubmit: (data: LocationFormData) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

function LocationForm({ location, onSubmit, onCancel, isSubmitting }: LocationFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LocationFormData>({
    defaultValues: {
      name: location?.name ?? '',
      ...addressOf(location),
      capacity: location?.capacity?.toString() ?? '',
      equipment: location?.equipment?.join(', ') ?? '',
      notes: location?.notes ?? '',
      is_erp: location?.is_erp ?? false,
      is_active: location?.is_active ?? true,
    },
  })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="space-y-2 sm:col-span-3">
          <Label htmlFor="location-name">Nom *</Label>
          <Input id="location-name" {...register('name', { validate: (v) => v.trim() !== '' || 'Nom requis' })} />
          {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="location-capacity">Places</Label>
          <Input id="location-capacity" type="number" min={1} step={1} {...register('capacity')} />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="location-street">Adresse</Label>
          <Input id="location-street" {...register('street')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location-postal">Code postal</Label>
          <Input id="location-postal" {...register('postal_code')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location-city">Ville</Label>
          <Input id="location-city" {...register('city')} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="location-equipment">Équipements, séparés par des virgules</Label>
        <Input id="location-equipment" placeholder="Vidéoprojecteur, paperboard, wifi" {...register('equipment')} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location-notes">Accès et consignes</Label>
        <Textarea id="location-notes" {...register('notes')} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-primary" {...register('is_erp')} />
          Établissement recevant du public
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-primary" {...register('is_active')} />
          Proposé dans les sessions
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          Annuler
        </Button>
      </div>
    </form>
  )
}
