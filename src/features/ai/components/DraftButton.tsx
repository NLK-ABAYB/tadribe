import { Loader2, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DraftButtonProps {
  label: string
  pending: boolean
  onClick: () => void
}

/** Asks the AI for a draft. Nothing is saved: the person reviews it first. */
export function DraftButton({ label, pending, onClick }: DraftButtonProps) {
  return (
    <Button type="button" variant="outline" onClick={onClick} disabled={pending} className="shrink-0">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
      {pending ? 'Rédaction en cours…' : label}
    </Button>
  )
}
