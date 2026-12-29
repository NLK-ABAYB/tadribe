import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { decodeCsv, parseCsv, readRecords, type CsvColumn } from '@/lib/csv'
import type { ImportPlan } from '../lib/csv-import'

interface CsvImportCardProps<Field extends string, Row> {
  title: string
  columns: CsvColumn<Field>[]
  required: Field[]
  prepare: (records: Record<Field, string>[]) => Promise<ImportPlan<Row>>
  save: (rows: Row[]) => Promise<unknown>
  onClose: () => void
}

export function CsvImportCard<Field extends string, Row>({
  title,
  columns,
  required,
  prepare,
  save,
  onClose,
}: CsvImportCardProps<Field, Row>) {
  const [plan, setPlan] = useState<ImportPlan<Row> | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleFile(file: File | undefined) {
    setPlan(null)
    setError('')
    if (!file) return
    setBusy(true)
    try {
      const { records, found } = readRecords(parseCsv(decodeCsv(await file.arrayBuffer())), columns)
      const missing = columns.filter(({ field }) => required.includes(field) && !found.includes(field))
      if (missing.length > 0) {
        setError(`Colonne introuvable : ${missing.map((c) => c.header).join(', ')}. La première ligne doit contenir les titres.`)
      } else if (records.length === 0) {
        setError('Ce fichier ne contient aucune ligne.')
      } else {
        setPlan(await prepare(records))
      }
    } catch {
      setError('Ce fichier n’a pas pu être lu. Enregistrez-le au format CSV puis réessayez.')
    } finally {
      setBusy(false)
    }
  }

  async function handleImport() {
    if (!plan) return
    setBusy(true)
    try {
      await save(plan.rows)
      toast.success(plan.rows.length > 1 ? `${plan.rows.length} lignes importées` : '1 ligne importée')
      onClose()
    } catch {
      toast.error('L’import a échoué, rien n’a été ajouté')
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Colonnes reconnues, dans n’importe quel ordre : {columns.map((c) => c.header).join(', ')}. Seule
          {required.length > 1 ? 's' : ''} {columns.filter((c) => required.includes(c.field)).map((c) => c.header).join(' et ')}{' '}
          {required.length > 1 ? 'sont obligatoires' : 'est obligatoire'}.
        </p>
        <div className="max-w-md space-y-2">
          <Label htmlFor="csv-file">Fichier CSV</Label>
          <Input id="csv-file" type="file" accept=".csv,.txt,text/csv" disabled={busy} onChange={(e) => handleFile(e.target.files?.[0])} />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {plan && (
          <div className="space-y-2 text-sm">
            <p className="font-medium">
              {plan.rows.length} ligne{plan.rows.length > 1 ? 's' : ''} à ajouter
              {plan.skipped.length > 0 && `, ${plan.skipped.length} ignorée${plan.skipped.length > 1 ? 's' : ''}`}
            </p>
            {plan.skipped.length > 0 && (
              <ul className="max-h-48 divide-y overflow-y-auto rounded-lg border px-3">
                {plan.skipped.map(({ line, name, reason }) => (
                  <li key={line} className="py-2">
                    <span className="font-medium">Ligne {line}</span>
                    {name && `, ${name}`}
                    <span className="block text-muted-foreground">{reason}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleImport} disabled={busy || !plan?.rows.length}>
            {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Importer
          </Button>
          <Button variant="outline" onClick={onClose}>Annuler</Button>
        </div>
      </CardContent>
    </Card>
  )
}
