import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { DraftButton } from '@/features/ai/components/DraftButton'
import { useComplaintHelp } from '@/features/ai/hooks/use-ai'

interface ComplaintHelpProps {
  complaintId: string
  onCause: (cause: string) => void
  onResponse: (response: string) => void
}

/** Possible causes and a draft answer. The person checks the facts and picks what to keep. */
export function ComplaintHelp({ complaintId, onCause, onResponse }: ComplaintHelpProps) {
  const help = useComplaintHelp()
  const draft = help.data

  async function handleDraft() {
    try {
      await help.mutateAsync(complaintId)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'La proposition n’a pas pu être rédigée')
    }
  }

  return (
    <div className="space-y-4 rounded-lg border bg-accent/40 p-4 text-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <DraftButton label="Proposer des pistes" pending={help.isPending} onClick={handleDraft} />
        <p className="text-xs text-muted-foreground">
          L’IA ne connaît que les faits rapportés, sans les noms connus de votre organisme. Vérifiez avant de retenir une
          cause.
        </p>
      </div>
      {draft && (
        <>
          <div>
            <h3 className="font-medium">Causes possibles</h3>
            <ul className="divide-y">
              {draft.causes.map((cause) => (
                <li key={cause} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="min-w-0 flex-1 basis-60">{cause}</span>
                  <Button type="button" size="sm" variant="outline" onClick={() => onCause(cause)}>
                    Retenir
                  </Button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-medium">À vérifier</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {draft.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="font-medium">Projet de réponse</h3>
            <p className="whitespace-pre-wrap rounded-md bg-card p-3">{draft.response}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => onResponse(draft.response)}>
              Reprendre dans « Réponse apportée »
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
