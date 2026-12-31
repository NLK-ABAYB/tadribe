import { useState, useMemo } from 'react'
import { Loader2, Plus, Mail, Star, Trash2, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'

import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { useAuthContext } from '@/features/auth/auth-context'
import {
  useEmailTemplates,
  useCreateEmailTemplate,
  useUpdateEmailTemplate,
  useDeleteEmailTemplate,
  useSetDefaultTemplate,
  type EmailTemplate,
} from '../hooks/use-email-templates'
import { VARIABLE_CATALOG, renderTemplate } from '../lib/template'

const DOC_TYPES: { key: string; label: string }[] = [
  { key: 'devis', label: 'Devis' },
  { key: 'convention', label: 'Convention' },
  { key: 'facture', label: 'Facture' },
  { key: 'certificat', label: 'Certificat' },
  { key: 'convocation', label: 'Convocation' },
]

/** Preview values so staff can see what the template renders. */
const PREVIEW_CONTEXT: Record<string, Record<string, unknown>> = {
  devis: {
    quote: { reference: 'DEV-2026-042', total_ht: '1 250,00 €', total_ttc: '1 500,00 €', valid_until: '15/04/2026' },
    recipient: { first_name: 'Claire', last_name: 'Martin' },
    company: { name: 'ACME SAS' },
    organization: { name: 'Tadribe Formation' },
    sender: { full_name: 'Paul Dupont' },
  },
  convention: {
    convention: { reference: 'CONV-2026-017' },
    formation: { title: 'Gestion de projet agile' },
    session: { start_date: '02/04/2026', end_date: '04/04/2026' },
    recipient: { first_name: 'Claire', last_name: 'Martin' },
    company: { name: 'ACME SAS' },
    organization: { name: 'Tadribe Formation' },
  },
  facture: {
    invoice: { invoice_number: 'FAC-2026-091', total_ht: '1 250,00 €', total_ttc: '1 500,00 €', due_date: '30/04/2026', amount_paid: '0,00 €' },
    recipient: { first_name: 'Claire', last_name: 'Martin' },
    company: { name: 'ACME SAS' },
    organization: { name: 'Tadribe Formation' },
  },
  certificat: {
    certificate: { reference: 'CERT-2026-056' },
    formation: { title: 'Gestion de projet agile', duration_hours: 21 },
    session: { start_date: '02/04/2026', end_date: '04/04/2026' },
    beneficiary: { first_name: 'Claire', last_name: 'Martin' },
    organization: { name: 'Tadribe Formation' },
  },
  convocation: {
    formation: { title: 'Gestion de projet agile' },
    session: { start_date: '02/04/2026', end_date: '04/04/2026', location: 'Formation à distance' },
    dossier: { link: 'https://tadribe.fr/inscription/exemple' },
    beneficiary: { first_name: 'Claire', last_name: 'Martin' },
    organization: { name: 'Tadribe Formation' },
  },
}

interface FormState {
  id?: string
  document_type: string
  name: string
  subject: string
  body: string
  is_default: boolean
}

const EMPTY_FORM: FormState = {
  document_type: 'devis',
  name: '',
  subject: '',
  body: '',
  is_default: false,
}

export function EmailTemplatesPage() {
  const { profile } = useAuthContext()
  const { data: templates, isLoading } = useEmailTemplates()
  const createTemplate = useCreateEmailTemplate()
  const updateTemplate = useUpdateEmailTemplate()
  const deleteTemplate = useDeleteEmailTemplate()
  const setDefault = useSetDefaultTemplate()

  const [editing, setEditing] = useState<FormState | null>(null)
  const [preview, setPreview] = useState(true)

  const grouped = useMemo(() => {
    const groups = new Map<string, EmailTemplate[]>()
    for (const t of templates ?? []) {
      const arr = groups.get(t.document_type) ?? []
      arr.push(t)
      groups.set(t.document_type, arr)
    }
    return groups
  }, [templates])

  const availableVariables = editing ? VARIABLE_CATALOG[editing.document_type] ?? [] : []

  const previewSubject = editing
    ? renderTemplate(editing.subject, PREVIEW_CONTEXT[editing.document_type] ?? {}, { escape: false })
    : ''
  const previewBody = editing
    ? renderTemplate(editing.body, PREVIEW_CONTEXT[editing.document_type] ?? {}, { escape: false })
    : ''

  function startCreate(docType: string) {
    setEditing({ ...EMPTY_FORM, document_type: docType })
  }
  function startEdit(t: EmailTemplate) {
    setEditing({
      id: t.id,
      document_type: t.document_type,
      name: t.name,
      subject: t.subject,
      body: t.body,
      is_default: t.is_default,
    })
  }
  function cancelEdit() {
    setEditing(null)
  }

  async function handleSave() {
    if (!profile?.organization_id || !editing) return
    if (!editing.name.trim() || !editing.subject.trim() || !editing.body.trim()) {
      toast.error('Nom, objet et corps sont requis')
      return
    }
    try {
      if (editing.id) {
        await updateTemplate.mutateAsync({
          id: editing.id,
          document_type: editing.document_type,
          name: editing.name,
          subject: editing.subject,
          body: editing.body,
          is_default: editing.is_default,
        })
      } else {
        await createTemplate.mutateAsync({
          organization_id: profile.organization_id,
          document_type: editing.document_type,
          name: editing.name,
          subject: editing.subject,
          body: editing.body,
          is_default: editing.is_default,
          created_by: profile.id,
        })
      }
      toast.success(editing.id ? 'Template mis à jour' : 'Template créé')
      setEditing(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  async function handleDelete(t: EmailTemplate) {
    if (!confirm(`Supprimer le template "${t.name}" ?`)) return
    try {
      await deleteTemplate.mutateAsync(t.id)
      toast.success('Template supprimé')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  async function handleMakeDefault(t: EmailTemplate) {
    if (!profile?.organization_id) return
    try {
      await setDefault.mutateAsync({
        id: t.id,
        documentType: t.document_type,
        orgId: profile.organization_id,
      })
      toast.success(`"${t.name}" est désormais le template par défaut`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur')
    }
  }

  function insertVariable(path: string) {
    if (!editing) return
    setEditing({ ...editing, body: `${editing.body}{{${path}}}` })
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Paramètres', href: '/dashboard/parametres' },
          { label: 'Templates email' },
        ]}
      />

      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Mail className="h-6 w-6" />
          Templates email
        </h1>
        <p className="text-muted-foreground mt-1">
          Personnalisez les emails envoyés pour chaque type de document. Un template "par défaut" par
          catégorie pré-remplit la boîte d'envoi.
        </p>
      </div>

      {editing ? (
        <div className="grid gap-4 md:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                {editing.id ? 'Modifier le template' : 'Nouveau template'} —{' '}
                {DOC_TYPES.find((d) => d.key === editing.document_type)?.label}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nom interne</Label>
                <Input
                  id="name"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="Ex. Relance devis"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Objet</Label>
                <Input
                  id="subject"
                  value={editing.subject}
                  onChange={(e) => setEditing({ ...editing, subject: e.target.value })}
                  placeholder="Votre devis {{quote.reference}}"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="body">Corps du message</Label>
                <Textarea
                  id="body"
                  rows={10}
                  value={editing.body}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                    setEditing({ ...editing, body: e.target.value })
                  }
                  placeholder="Bonjour {{recipient.first_name}}, veuillez trouver ci-joint..."
                  className="font-mono text-sm"
                />
              </div>
              <div className="flex items-center gap-3 text-sm">
                <input
                  id="is-default"
                  type="checkbox"
                  checked={editing.is_default}
                  onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })}
                />
                <Label htmlFor="is-default" className="font-normal">
                  Définir comme template par défaut pour ce type
                </Label>
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="ghost" size="sm" onClick={() => setPreview(!preview)}>
                  {preview ? <EyeOff className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
                  {preview ? 'Masquer' : 'Afficher'} l'aperçu
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={cancelEdit}>Annuler</Button>
                  <Button onClick={handleSave}>Enregistrer</Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Variables disponibles</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {availableVariables.map((v) => (
                  <button
                    key={v.path}
                    type="button"
                    onClick={() => insertVariable(v.path)}
                    className="w-full text-left rounded px-2 py-1.5 hover:bg-muted text-xs font-mono"
                    title={`Cliquer pour insérer dans le corps · ${v.description}`}
                  >
                    <span className="text-primary">{`{{${v.path}}}`}</span>
                    <span className="block text-muted-foreground font-sans mt-0.5 text-[11px]">
                      {v.description}
                    </span>
                  </button>
                ))}
              </CardContent>
            </Card>

            {preview && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Aperçu (données fictives)</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Objet</p>
                    <p className="font-medium">{previewSubject || '—'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Corps</p>
                    <div className="whitespace-pre-wrap rounded border bg-muted/40 p-2 text-xs">
                      {previewBody || '—'}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {DOC_TYPES.map((docType) => {
            const docTemplates = grouped.get(docType.key) ?? []
            return (
              <Card key={docType.key}>
                <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
                  <CardTitle className="text-base">{docType.label}</CardTitle>
                  <Button size="sm" variant="outline" onClick={() => startCreate(docType.key)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Nouveau
                  </Button>
                </CardHeader>
                <CardContent className="pt-0">
                  {docTemplates.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                      Aucun template. Le CRM utilise un corps générique à l'envoi.
                    </p>
                  ) : (
                    <div className="divide-y">
                      {docTemplates.map((t) => (
                        <div key={t.id} className="flex items-center justify-between py-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-medium">{t.name}</span>
                              {t.is_default && (
                                <Badge variant="success" className="gap-1 text-[10px]">
                                  <Star className="h-3 w-3" />
                                  Par défaut
                                </Badge>
                              )}
                              {t.variables_used && t.variables_used.length > 0 && (
                                <span className="text-xs text-muted-foreground">
                                  {t.variables_used.length} variable
                                  {t.variables_used.length > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate mt-0.5">{t.subject}</p>
                          </div>
                          <div className="flex items-center gap-1">
                            {!t.is_default && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleMakeDefault(t)}
                                title="Définir par défaut"
                              >
                                <Star className="h-4 w-4" />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" onClick={() => startEdit(t)}>
                              Modifier
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(t)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
