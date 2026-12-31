import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import { downloadDocument, useUploadDocument } from '@/features/documents/hooks/use-documents'
import { ACCEPTED_FILES, fileProblem } from '@/features/documents/lib/files'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'
import { useOnboardingSettings, useSaveOnboardingSettings } from './use-welcome'

type Settings = Tables<'onboarding_settings'>
type DocumentKind = 'livret_accueil' | 'reglement_interieur'

/** Documents of the whole organization: a file attached to a person or a session is never offered. */
function useGeneralDocuments() {
  return useQuery({
    queryKey: ['documents', 'general'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('documents')
        .select('id, title, file_url, document_type')
        .in('document_type', ['livret_accueil', 'reglement_interieur'])
        .is('beneficiary_id', null)
        .is('enrollment_id', null)
        .is('session_id', null)
        .is('company_id', null)
        .is('trainer_id', null)
        .is('funding_dossier_id', null)
        .is('invoice_id', null)
        .is('subcontractor_id', null)
        .is('partnership_id', null)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function WelcomeSettingsPage() {
  const { profile } = useAuthContext()
  const { data: settings, isLoading, isError } = useOnboardingSettings(profile?.organization_id)
  const save = useSaveOnboardingSettings()
  const canEdit = profile?.role === 'admin_of' || profile?.role === 'gestionnaire'

  async function handleSave(changes: Partial<Settings>) {
    if (!profile?.organization_id) return
    try {
      await save.mutateAsync({ ...changes, organization_id: profile.organization_id })
      toast.success('Enregistré')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'L’enregistrement a échoué')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Inscriptions', href: '/dashboard/inscriptions' }, { label: 'Dossier d’accueil' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Dossier d’accueil</h1>
        <p className="text-muted-foreground">Ce que chaque inscrit reçoit avant de commencer (Ind. 9)</p>
      </div>
      {isLoading ? (
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      ) : isError ? (
        <p className="text-sm text-destructive">Impossible de charger ces réglages.</p>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <DocumentChoice
              kind="livret_accueil"
              title="Livret d’accueil"
              hint="Horaires, accès, contacts, déroulement."
              current={settings?.booklet_document_id ?? null}
              canEdit={canEdit}
              onChange={(id) => handleSave({ booklet_document_id: id })}
            />
            <DocumentChoice
              kind="reglement_interieur"
              title="Règlement intérieur"
              hint="Chaque inscrit l’accepte en ligne. La date et le nom sont conservés."
              current={settings?.rules_document_id ?? null}
              canEdit={canEdit}
              onChange={(id) => handleSave({ rules_document_id: id })}
            />
          </div>
          <SendingCard
            key={settings?.updated_at ?? 'new'}
            settings={settings ?? null}
            canEdit={canEdit}
            isSaving={save.isPending}
            onSave={handleSave}
          />
        </>
      )}
    </div>
  )
}

interface DocumentChoiceProps {
  kind: DocumentKind
  title: string
  hint: string
  current: string | null
  canEdit: boolean
  onChange: (id: string | null) => Promise<void>
}

function DocumentChoice({ kind, title, hint, current, canEdit, onChange }: DocumentChoiceProps) {
  const { profile } = useAuthContext()
  const { data } = useGeneralDocuments()
  const upload = useUploadDocument()
  const fieldId = useId()
  const documents = data?.filter((d) => d.document_type === kind) ?? []
  const selected = documents.find((d) => d.id === current)

  async function handleFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    if (!file || !profile?.organization_id) return
    const problem = fileProblem(file)
    if (problem) {
      toast.error(problem)
      input.value = ''
      return
    }
    try {
      const id = await upload.mutateAsync({
        file,
        title: file.name.replace(/\.[^.]+$/, ''),
        document_type: kind,
        organization_id: profile.organization_id,
        uploaded_by: profile.id,
      })
      await onChange(id)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le document n’a pas été ajouté')
    } finally {
      input.value = ''
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor={`${fieldId}-choice`}>Document remis</Label>
          <Select
            id={`${fieldId}-choice`}
            value={selected?.id ?? ''}
            disabled={!canEdit}
            onChange={(event) => onChange(event.target.value || null)}
          >
            <option value="">Aucun</option>
            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.title}
              </option>
            ))}
          </Select>
        </div>
        {selected && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadDocument(selected).catch(() => toast.error('Le téléchargement a échoué'))}
          >
            Voir le document
          </Button>
        )}
        {canEdit && (
          <div className="space-y-2">
            <Label htmlFor={`${fieldId}-file`}>{documents.length ? 'Ajouter une nouvelle version' : 'Ajouter le document'}</Label>
            <Input
              id={`${fieldId}-file`}
              type="file"
              accept={ACCEPTED_FILES}
              disabled={upload.isPending}
              onChange={(event) => handleFile(event.target)}
            />
            <p className="text-xs text-muted-foreground">De préférence un PDF, lisible sur téléphone</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface SendingCardProps {
  settings: Settings | null
  canEdit: boolean
  isSaving: boolean
  onSave: (changes: Partial<Settings>) => Promise<void>
}

function SendingCard({ settings, canEdit, isSaving, onSave }: SendingCardProps) {
  const [auto, setAuto] = useState(settings?.auto_send ?? false)
  const [days, setDays] = useState(String(settings?.days_before ?? 15))

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Envoi</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            onSave({ auto_send: auto, days_before: Number(days) })
          }}
        >
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-primary"
              checked={auto}
              disabled={!canEdit}
              onChange={(event) => setAuto(event.target.checked)}
            />
            <span>
              <span className="font-medium">Envoyer automatiquement</span>
              <span className="block text-muted-foreground">
                Chaque matin, aux inscrits confirmés qui n’ont pas encore reçu leur convocation.
              </span>
            </span>
          </label>
          {auto && (
            <div className="space-y-2">
              <Label htmlFor="days-before">Jours avant le début de la session</Label>
              <Input
                id="days-before"
                type="number"
                min={1}
                max={60}
                required
                className="max-w-32"
                value={days}
                disabled={!canEdit}
                onChange={(event) => setDays(event.target.value)}
              />
            </div>
          )}
          <p className="text-sm text-muted-foreground">
            Vous pouvez aussi envoyer les dossiers depuis chaque session. Le texte de l’email se modifie dans les{' '}
            <Link to="/dashboard/parametres/emails" className="text-primary underline">
              modèles d’email
            </Link>
            , avec un modèle « Convocation » par défaut.
          </p>
          {canEdit && (
            <Button type="submit" size="sm" disabled={isSaving}>
              {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Enregistrer
            </Button>
          )}
        </form>
      </CardContent>
    </Card>
  )
}
