import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DEFAULT_SCALE, type Question } from '../lib/survey'

interface QuestionEditorProps {
  questions: Question[]
  onSave: (questions: Question[]) => void
  isSaving: boolean
}

export function QuestionEditor({ questions, onSave, isSaving }: QuestionEditorProps) {
  const [draft, setDraft] = useState(questions)
  const complete = draft.every((q) => q.text.trim() !== '')

  function change(id: string, updates: Partial<Question>) {
    setDraft((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)))
  }

  function add() {
    setDraft((prev) => [...prev, { id: crypto.randomUUID(), text: '', type: 'rating', scale: DEFAULT_SCALE }])
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Les questions restent modifiables jusqu’à la première réponse.
      </p>
      <ol className="space-y-3">
        {draft.map((q, i) => (
          <li key={q.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
            <Input
              aria-label={`Question ${i + 1}`}
              className="w-full sm:flex-1"
              value={q.text}
              onChange={(e) => change(q.id, { text: e.target.value })}
            />
            <Select
              aria-label={`Type de la question ${i + 1}`}
              className="w-auto"
              value={q.type}
              onChange={(e) => change(q.id, { type: e.target.value as Question['type'] })}
            >
              <option value="rating">Note</option>
              <option value="text">Texte libre</option>
            </Select>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Supprimer la question ${i + 1}`}
              onClick={() => setDraft((prev) => prev.filter((other) => other.id !== q.id))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={add}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter une question
        </Button>
        <Button disabled={isSaving || !complete || draft === questions} onClick={() => onSave(draft)}>
          Enregistrer
        </Button>
      </div>
    </div>
  )
}
