import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { useSaveOnboardingSettings } from '@/features/welcome/use-welcome'
import type { Tables } from '@/types/supabase'

interface SurveySendingFormProps {
  settings: Tables<'onboarding_settings'> | null
  onSaved: () => void
}

export function SurveySendingForm({ settings, onSaved }: SurveySendingFormProps) {
  const { profile } = useAuthContext()
  const save = useSaveOnboardingSettings()
  const canEdit = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'
  const [values, setValues] = useState({
    survey_auto_trainees: settings?.survey_auto_trainees ?? false,
    survey_auto_companies: settings?.survey_auto_companies ?? false,
    survey_reminder: settings?.survey_reminder ?? true,
  })
  const isAutomatic = values.survey_auto_trainees || values.survey_auto_companies

  const options: { name: keyof typeof values; label: string; hint: string; hidden?: boolean }[] = [
    {
      name: 'survey_auto_trainees',
      label: 'Aux stagiaires et apprentis',
      hint: 'Dès le lendemain de la fin de la session, puis trois mois après. Les apprentis évaluent aussi les cours.',
    },
    {
      name: 'survey_auto_companies',
      label: 'Aux entreprises',
      hint: 'Un mois après la session, à une seule adresse : le contact formation s’il existe, sinon un autre contact, sinon l’adresse de l’entreprise.',
    },
    {
      name: 'survey_reminder',
      label: 'Relancer une fois après 7 jours',
      hint: 'Seulement s’il manque des réponses. Le rappel part à tous, car on ne sait pas qui a répondu.',
      hidden: !isAutomatic,
    },
  ]

  async function handleSave() {
    if (!profile?.organization_id) return
    try {
      await save.mutateAsync({ ...values, organization_id: profile.organization_id })
      toast.success(isAutomatic ? 'Envoi automatique activé' : 'Envoi automatique désactivé')
      onSaved()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’enregistrement a échoué')
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Envoyer les questionnaires par email</CardTitle>
        <p className="text-sm text-muted-foreground">
          Chaque matin, pour les sessions que vous avez passées à « Terminée ». Les questionnaires de plus de 14 jours ne
          partent pas seuls.
        </p>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            handleSave()
          }}
        >
          {options.filter((o) => !o.hidden).map(({ name, label, hint }) => (
            <label key={name} className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
                checked={values[name]}
                disabled={!canEdit}
                onChange={(event) => setValues({ ...values, [name]: event.target.checked })}
              />
              <span>
                <span className="font-medium">{label}</span>
                <span className="block max-w-prose text-muted-foreground">{hint}</span>
              </span>
            </label>
          ))}
          <p className="text-sm text-muted-foreground">Le lien destiné aux financeurs reste à envoyer vous-même.</p>
          {canEdit && (
            <Button type="submit" size="sm" disabled={save.isPending}>
              {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  )
}
