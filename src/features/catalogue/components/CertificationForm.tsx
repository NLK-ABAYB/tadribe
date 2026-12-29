import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { Tables } from '@/types/supabase'
import { normalizeCode, readBlocks } from '../lib/certification'

export interface CertificationValues {
  registry: string
  code: string
  title: string
  level: number | null
  certifier: string | null
  valid_until: string | null
  blocks: { title: string; skills: string[] }[]
}

interface CertificationFormProps {
  certification?: Tables<'certifications'>
  onSubmit: (values: CertificationValues) => Promise<void>
  onCancel: () => void
  isSubmitting: boolean
}

const EMPTY_BLOCK = { title: '', skills: '' }

export function CertificationForm({ certification, onSubmit, onCancel, isSubmitting }: CertificationFormProps) {
  const [registry, setRegistry] = useState(certification?.registry ?? 'rncp')
  const [code, setCode] = useState(certification?.code ?? '')
  const [blocks, setBlocks] = useState(() => {
    const saved = readBlocks(certification?.blocks ?? null)
    return saved.length ? saved.map((b) => ({ title: b.title, skills: b.skills.join('\n') })) : [EMPTY_BLOCK]
  })
  const normalized = normalizeCode(registry, code)
  const incomplete = blocks.some((b) => b.skills.trim() && !b.title.trim())

  function changeBlock(index: number, updates: Partial<typeof EMPTY_BLOCK>) {
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, ...updates } : b)))
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!normalized || incomplete) return
    const values = new FormData(event.currentTarget)
    const text = (name: string) => String(values.get(name) ?? '').trim()
    onSubmit({
      registry,
      code: normalized,
      title: text('title'),
      level: registry === 'rncp' && text('level') ? Number(text('level')) : null,
      certifier: text('certifier') || null,
      valid_until: text('valid_until') || null,
      blocks: blocks
        .filter((b) => b.title.trim())
        .map((b) => ({
          title: b.title.trim(),
          skills: [...new Set(b.skills.split('\n').map((s) => s.trim()).filter(Boolean))],
        })),
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cert-registry">Répertoire</Label>
          <Select id="cert-registry" value={registry} onChange={(e) => setRegistry(e.target.value)}>
            <option value="rncp">RNCP</option>
            <option value="rs">Répertoire spécifique (RS)</option>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="cert-code">Numéro *</Label>
          <Input id="cert-code" required placeholder="ex : 37123" value={code} onChange={(e) => setCode(e.target.value)} />
          {code && !normalized && <p className="text-sm text-destructive">Indiquez le numéro de la fiche</p>}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="cert-title">Intitulé *</Label>
          <Input id="cert-title" name="title" required defaultValue={certification?.title} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cert-certifier">Certificateur</Label>
          <Input id="cert-certifier" name="certifier" defaultValue={certification?.certifier ?? ''} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cert-valid">Fin d’enregistrement</Label>
          <Input id="cert-valid" name="valid_until" type="date" defaultValue={certification?.valid_until ?? ''} />
        </div>
        {registry === 'rncp' && (
          <div className="space-y-2">
            <Label htmlFor="cert-level">Niveau</Label>
            <Select id="cert-level" name="level" defaultValue={certification?.level ?? ''}>
              <option value="">Non précisé</option>
              {[3, 4, 5, 6, 7, 8].map((level) => <option key={level} value={level}>Niveau {level}</option>)}
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium">Blocs de compétences du référentiel</p>
        {blocks.map((block, index) => (
          <div key={index} className="space-y-2 rounded-lg border p-3">
            <div className="flex gap-2">
              <Input
                aria-label={`Intitulé du bloc ${index + 1}`}
                placeholder="Intitulé du bloc"
                value={block.title}
                onChange={(e) => changeBlock(index, { title: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Retirer le bloc ${index + 1}`}
                onClick={() => setBlocks((prev) => prev.filter((_, i) => i !== index))}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <Textarea
              aria-label={`Compétences du bloc ${index + 1}, une par ligne`}
              placeholder="Une compétence par ligne"
              rows={4}
              value={block.skills}
              onChange={(e) => changeBlock(index, { skills: e.target.value })}
            />
          </div>
        ))}
        {incomplete && <p className="text-sm text-destructive">Donnez un intitulé à chaque bloc</p>}
        <Button type="button" variant="outline" size="sm" onClick={() => setBlocks((prev) => [...prev, EMPTY_BLOCK])}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter un bloc
        </Button>
      </div>

      <div className="flex gap-2 border-t pt-4">
        <Button type="submit" disabled={isSubmitting || incomplete}>Enregistrer</Button>
        <Button type="button" variant="outline" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  )
}
