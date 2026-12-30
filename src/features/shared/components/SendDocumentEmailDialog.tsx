import { useState, useEffect, useMemo } from 'react'
import { Loader2, Send, X, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSendDocumentEmail, type DocumentType } from '../hooks/use-send-document-email'
import { useEmailTemplates } from '@/features/email/hooks/use-email-templates'
import { renderTemplate } from '@/features/email/lib/template'

const isEmail = (value: string) => z.string().email().safeParse(value).success

interface SendDocumentEmailDialogProps {
  open: boolean
  onClose: () => void
  documentType: DocumentType
  documentId: string
  pdfFilename: string
  buildPdfBlob: () => Promise<Blob>
  defaultTo?: string | null
  defaultSubject: string
  defaultBody: string
  /**
   * Variables map for `{{path.to.var}}` interpolation when a template is picked.
   * See VARIABLE_CATALOG in @/features/email/lib/template for the keys each
   * document type exposes. When no template is picked, the dialog ignores this.
   */
  variables?: Record<string, unknown>
  /** Runs once the email has left. */
  onSent?: () => void
}

export function SendDocumentEmailDialog({
  open,
  onClose,
  documentType,
  documentId,
  pdfFilename,
  buildPdfBlob,
  defaultTo,
  defaultSubject,
  defaultBody,
  variables,
  onSent,
}: SendDocumentEmailDialogProps) {
  const sendEmail = useSendDocumentEmail()
  const { data: templates } = useEmailTemplates(documentType)

  const [templateId, setTemplateId] = useState<string>('')
  const [to, setTo] = useState(defaultTo ?? '')
  const [cc, setCc] = useState('')
  const [subject, setSubject] = useState(defaultSubject)
  const [body, setBody] = useState(defaultBody)
  const [building, setBuilding] = useState(false)

  // Pick the default template when the dialog opens, if one exists.
  const defaultTemplate = useMemo(
    () => templates?.find((t) => t.is_default),
    [templates],
  )

  useEffect(() => {
    if (!open) return
    setTo(defaultTo ?? '')
    setCc('')
    const tpl = defaultTemplate
    if (tpl && variables) {
      setTemplateId(tpl.id)
      setSubject(renderTemplate(tpl.subject, variables, { escape: false }))
      setBody(renderTemplate(tpl.body, variables, { escape: false }))
    } else {
      setTemplateId('')
      setSubject(defaultSubject)
      setBody(defaultBody)
    }
  }, [open, defaultTo, defaultSubject, defaultBody, defaultTemplate, variables])

  function handleTemplateChange(nextId: string) {
    setTemplateId(nextId)
    if (!nextId) {
      setSubject(defaultSubject)
      setBody(defaultBody)
      return
    }
    const tpl = templates?.find((t) => t.id === nextId)
    if (!tpl) return
    setSubject(renderTemplate(tpl.subject, variables ?? {}, { escape: false }))
    setBody(renderTemplate(tpl.body, variables ?? {}, { escape: false }))
  }

  if (!open) return null

  async function handleSend() {
    const recipient = to.trim()
    const copy = cc.trim()
    if (!isEmail(recipient)) {
      toast.error('L’adresse du destinataire n’est pas valide')
      return
    }
    if (copy && !isEmail(copy)) {
      toast.error('L’adresse en copie (CC) n’est pas valide')
      return
    }
    setBuilding(true)
    try {
      const blob = await buildPdfBlob()
      await sendEmail.mutateAsync({
        document_type: documentType,
        document_id: documentId,
        to: recipient,
        cc: copy || undefined,
        subject,
        body,
        pdf_blob: blob,
        pdf_filename: pdfFilename,
        // When a template is picked, the edge function re-interpolates
        // server-side from variables so staff can't tamper with the rendered
        // content. When not, the dialog's local edits are sent as-is.
        template_id: templateId || undefined,
        variables: templateId ? variables : undefined,
      })
      toast.success('Email envoyé')
      onSent?.()
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'envoi")
    } finally {
      setBuilding(false)
    }
  }

  const isPending = building || sendEmail.isPending
  const hasTemplates = (templates?.length ?? 0) > 0

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
      onClick={() => !isPending && onClose()}
    >
      <div
        className="bg-background rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-background">
          <h2 className="text-lg font-semibold">Envoyer par email</h2>
          <Button variant="ghost" size="icon" onClick={onClose} disabled={isPending}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-4 space-y-4">
          {hasTemplates && (
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Template
              </Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
                value={templateId}
                onChange={(e) => handleTemplateChange(e.target.value)}
              >
                <option value="">— Message libre —</option>
                {templates?.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                    {t.is_default ? ' (par défaut)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="space-y-2">
            <Label>Destinataire *</Label>
            <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="exemple@domaine.fr" />
          </div>
          <div className="space-y-2">
            <Label>CC</Label>
            <Input type="email" value={cc} onChange={(e) => setCc(e.target.value)} placeholder="copie@domaine.fr" />
          </div>
          <div className="space-y-2">
            <Label>Objet *</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Message</Label>
            <textarea
              className="flex min-h-[160px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Le PDF <span className="font-mono">{pdfFilename}</span> sera joint automatiquement. Un pixel de
            suivi d'ouverture est inséré, et les liens <code className="font-mono">http(s)://</code> dans le
            corps sont tracés.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={onClose} disabled={isPending}>
              Annuler
            </Button>
            <Button onClick={handleSend} disabled={isPending || !to}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
              Envoyer
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
