import { toast } from 'sonner'
import type { SendResult } from './use-welcome'

export function reportSending({ sent, failed }: SendResult) {
  if (sent > 0) toast.success(sent > 1 ? `${sent} dossiers envoyés` : 'Dossier envoyé')
  for (const { name, reason } of failed.slice(0, 5)) toast.error(`${name} : ${reason}`)
  if (failed.length > 5) toast.error(`${failed.length - 5} autres envois ont échoué`)
}
