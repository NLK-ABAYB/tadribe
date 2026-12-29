import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { DEFAULT_SCALE, isComplete, type AnswerKey, type Question } from '../lib/survey'

interface QuestionEditorProps {
  questions: Question[]
  answerKey: AnswerKey
  /** Satisfaction surveys are anonymous and have no right answer. */
  allowChoice: boolean
  /** Trainee surveys can mark the questions that rate the trainer. */
  allowTrainer?: boolean
  onSave: (questions: Question[], answerKey: AnswerKey) => void
  isSaving: boolean
}

export function QuestionEditor({ questions, answerKey, allowChoice, allowTrainer, onSave, isSaving }: QuestionEditorProps) {
  const [draft, setDraft] = useState(questions)
  const [key, setKey] = useState(answerKey)
  const complete = draft.every((q) => isComplete(q, key))
  const unchanged = draft === questions && key === answerKey

  function change(id: string, updates: Partial<Question>) {
    setDraft((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)))
  }

  function changeType(question: Question, type: Question['type']) {
    change(question.id, { type, topic: undefined, options: type === 'choice' ? question.options ?? ['', ''] : undefined })
  }

  function removeOption(question: Question, index: number) {
    change(question.id, { options: question.options?.filter((_, i) => i !== index) })
    setKey(({ [question.id]: right, ...rest }) =>
      right === undefined || right === index ? rest : { ...rest, [question.id]: right > index ? right - 1 : right },
    )
  }

  function add() {
    const question: Question = allowChoice
      ? { id: crypto.randomUUID(), text: '', type: 'choice', scale: DEFAULT_SCALE, options: ['', ''] }
      : { id: crypto.randomUUID(), text: '', type: 'rating', scale: DEFAULT_SCALE }
    setDraft((prev) => [...prev, question])
  }

  function save() {
    const choices = draft.filter((q) => q.type === 'choice')
    onSave(draft, Object.fromEntries(choices.map((q) => [q.id, key[q.id]])))
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Les questions restent modifiables jusqu’à la première réponse.
        {allowChoice && ' Pour un choix multiple, cochez la bonne réponse : les apprenants ne la voient pas.'}
      </p>
      <ol className="space-y-3">
        {draft.map((q, i) => (
          <li key={q.id} className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <Input
                aria-label={`Question ${i + 1}`}
                placeholder="Question"
                className="w-full sm:flex-1"
                value={q.text}
                onChange={(e) => change(q.id, { text: e.target.value })}
              />
              <Select
                aria-label={`Type de la question ${i + 1}`}
                className="w-auto"
                value={q.type}
                onChange={(e) => changeType(q, e.target.value as Question['type'])}
              >
                {allowChoice && <option value="choice">Choix multiple</option>}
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
            </div>
            {allowTrainer && q.type === 'rating' && (
              <label className="flex w-fit items-center gap-2 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  className="h-4 w-4"
                  checked={q.topic === 'formateur'}
                  onChange={(e) => change(q.id, { topic: e.target.checked ? 'formateur' : undefined })}
                />
                Compte dans la note du formateur
              </label>
            )}
            {q.type === 'choice' && (
              <ul className="space-y-2 border-l-2 pl-3">
                {q.options?.map((option, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`right-${q.id}`}
                      aria-label={`Bonne réponse à la question ${i + 1} : choix ${index + 1}`}
                      className="h-4 w-4 shrink-0"
                      checked={key[q.id] === index}
                      onChange={() => setKey((prev) => ({ ...prev, [q.id]: index }))}
                    />
                    <Input
                      aria-label={`Question ${i + 1}, choix ${index + 1}`}
                      placeholder={`Choix ${index + 1}`}
                      value={option}
                      onChange={(e) =>
                        change(q.id, { options: q.options?.map((o, n) => (n === index ? e.target.value : o)) })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={(q.options?.length ?? 0) <= 2}
                      aria-label={`Supprimer le choix ${index + 1} de la question ${i + 1}`}
                      onClick={() => removeOption(q, index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </li>
                ))}
                <li>
                  <Button variant="ghost" size="sm" onClick={() => change(q.id, { options: [...(q.options ?? []), ''] })}>
                    <Plus className="mr-2 h-4 w-4" />
                    Ajouter un choix
                  </Button>
                </li>
              </ul>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={add}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter une question
        </Button>
        <Button disabled={isSaving || !complete || unchanged} onClick={save}>
          Enregistrer
        </Button>
        {!complete && (
          <p className="text-sm text-muted-foreground">
            Complétez chaque question{allowChoice && ', ses choix et sa bonne réponse'}.
          </p>
        )}
      </div>
    </div>
  )
}
