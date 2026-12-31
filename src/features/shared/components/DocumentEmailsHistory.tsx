import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Mail, Eye, MousePointerClick } from 'lucide-react'
import { useDocumentEmails, type DocumentType } from '../hooks/use-send-document-email'

interface DocumentEmailsHistoryProps {
  documentType: DocumentType
  documentId: string | undefined
}

export function DocumentEmailsHistory({ documentType, documentId }: DocumentEmailsHistoryProps) {
  const { data: emails } = useDocumentEmails(documentType, documentId)

  if (!emails || emails.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Mail className="h-4 w-4" />
          Emails envoyés ({emails.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="py-2 text-left">Date</th>
              <th className="py-2 text-left">Destinataire</th>
              <th className="py-2 text-left">Objet</th>
              <th className="py-2 text-left">Suivi</th>
              <th className="py-2 text-left">Statut</th>
            </tr>
          </thead>
          <tbody>
            {emails.map((e) => (
              <tr key={e.id} className="border-b last:border-0">
                <td className="py-2">{e.sent_at ? new Date(e.sent_at).toLocaleString('fr-FR') : '—'}</td>
                <td className="py-2">{e.to_email}</td>
                <td className="py-2 text-muted-foreground">{e.subject}</td>
                <td className="py-2">
                  <div className="flex items-center gap-3 text-xs">
                    <span
                      className="inline-flex items-center gap-1 text-muted-foreground"
                      title={
                        e.first_opened_at
                          ? `Première ouverture : ${new Date(e.first_opened_at).toLocaleString('fr-FR')}`
                          : 'Non ouvert'
                      }
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {e.open_count ?? 0}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 text-muted-foreground"
                      title="Clics sur les liens du message"
                    >
                      <MousePointerClick className="h-3.5 w-3.5" />
                      {e.click_count ?? 0}
                    </span>
                  </div>
                </td>
                <td className="py-2">
                  <Badge variant={e.status === 'sent' ? 'success' : 'destructive'} className="text-xs">
                    {e.status === 'sent' ? 'Envoyé' : e.status === 'failed' ? 'Échec' : 'Bounce'}
                  </Badge>
                  {e.error_message && <span className="text-xs text-red-600 ml-2">{e.error_message}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
