import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useUpdateLocation } from '@/features/sessions/hooks/use-locations'
import { toIsoDay } from '@/lib/dates'
import type { Tables } from '@/types/supabase'
import { ACCESSIBILITY_ANSWERS, ACCESSIBILITY_POINTS, readChecks, summarize, type AccessibilityChecks } from './accessibility'

export function AccessibilityForm({ location, onDone }: { location: Tables<'locations'>; onDone: () => void }) {
  const updateLocation = useUpdateLocation()
  const saved = readChecks(location.accessibility_checks)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    const checks = Object.fromEntries(
      Object.keys(ACCESSIBILITY_POINTS).flatMap((point) => (values.get(point) ? [[point, String(values.get(point))]] : [])),
    ) as AccessibilityChecks
    try {
      await updateLocation.mutateAsync({
        id: location.id,
        accessibility_checks: checks,
        accessibility_checked_on: toIsoDay(new Date()),
        accessibility_plan: String(values.get('plan')).trim() || null,
        is_accessible: summarize(checks).isAccessible,
      })
      toast.success('Contrôle enregistré')
      onDone()
    } catch {
      toast.error('Le contrôle n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="divide-y">
        {Object.entries(ACCESSIBILITY_POINTS).map(([point, label]) => (
          <fieldset key={point} className="py-3 sm:flex sm:items-center sm:justify-between sm:gap-6">
            <legend className="float-left text-sm sm:max-w-md">{label}</legend>
            <div className="clear-both flex gap-4 pt-2 text-sm sm:clear-none sm:pt-0">
              {Object.entries(ACCESSIBILITY_ANSWERS).map(([value, answer]) => (
                <label key={value} className="flex items-center gap-2 whitespace-nowrap">
                  <input
                    type="radio" name={point} value={value} className="h-4 w-4 accent-primary"
                    defaultChecked={saved[point as keyof typeof saved] === value}
                  />
                  {answer}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="space-y-2">
        <Label htmlFor="accessibility-plan">Ce que vous prévoyez pour les points à améliorer</Label>
        <Textarea
          id="accessibility-plan" name="plan" defaultValue={location.accessibility_plan ?? ''}
          placeholder="Une autre salle, une formation à distance, des travaux…"
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Cette liste vous aide à préparer l’accueil. Elle ne remplace pas un diagnostic réglementaire du bâtiment.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={updateLocation.isPending}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onDone}>Annuler</Button>
      </div>
    </form>
  )
}
