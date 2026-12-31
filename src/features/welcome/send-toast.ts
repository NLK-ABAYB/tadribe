import { toast } from 'sonner'
import type { SendResult } from './use-welcome'

export function reportSending({ sent, failed }: SendResult, one = 'Dossier envoyé', many = 'dossiers envoyés') {
  if (sent > 0) toast.success(sent > 1 ? `${sent} ${many}` : one)
  for (const { name, reason } of failed.slice(0, 5)) toast.error(`${name} : ${reason}`)
  if (failed.length > 5) toast.error(`${failed.length - 5} autres envois ont échoué`)
}
