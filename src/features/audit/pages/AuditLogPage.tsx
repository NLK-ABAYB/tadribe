import { useState } from 'react'
import { Loader2, Shield, ShieldCheck, ShieldAlert, Search, FileSearch } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useAuthContext } from '@/features/auth/auth-context'
import { useAuditLog, useVerifyAuditChain } from '../hooks/use-audit-log'
import type { AuditLogRow, AuditOperation } from '../lib/types'

const PAGE_SIZE = 50

const OP_VARIANT: Record<AuditOperation, 'default' | 'success' | 'warning' | 'destructive'> = {
  INSERT: 'success',
  UPDATE: 'default',
  DELETE: 'destructive',
}

const TABLE_LABELS: Record<string, string> = {
  qualiopi_assessments: 'Auto-évaluation Qualiopi',
  enrollments: 'Inscriptions',
  attendances: 'Émargements',
  invoices: 'Factures',
  quotes: 'Devis',
  payments: 'Paiements',
  certificates: 'Certificats',
  evaluations: 'Évaluations',
  complaints: 'Réclamations',
  improvement_actions: 'Actions correctives',
  beneficiaries: 'Bénéficiaires',
  profiles: 'Profils',
  conventions: 'Conventions',
}

export function AuditLogPage() {
  const { profile, organization } = useAuthContext()
  const [tableName, setTableName] = useState('')
  const [operation, setOperation] = useState<AuditOperation | ''>('')
  const [recordId, setRecordId] = useState('')
  const [page, setPage] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filters = {
    tableName: tableName || undefined,
    operation: (operation || undefined) as AuditOperation | undefined,
    recordId: recordId || undefined,
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
  }

  const { data, isLoading } = useAuditLog(filters)
  const { data: chainBreak } = useVerifyAuditChain(organization?.id)

  const rows = data?.rows ?? []
  const total = data?.count ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  if (profile?.role !== 'admin_of' && profile?.role !== 'gestionnaire') {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Shield className="h-12 w-12 text-muted-foreground" />
        <p className="mt-4 text-muted-foreground">Accès réservé aux administrateurs.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Audit trail' }]} />

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit trail</h1>
          <p className="text-muted-foreground mt-1">
            Journal cryptographique des mutations critiques — intégrité chaînée par SHA-256.
          </p>
        </div>
        <ChainIntegrityBadge broken={!!chainBreak} loading={!organization} />
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="table-filter">Table</Label>
              <select
                id="table-filter"
                className="w-full mt-1 border rounded-md px-3 py-2 text-sm bg-background"
                value={tableName}
                onChange={(e) => {
                  setTableName(e.target.value)
                  setPage(0)
                }}
              >
                <option value="">Toutes</option>
                {Object.entries(TABLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="op-filter">Opération</Label>
              <select
                id="op-filter"
                className="w-full mt-1 border rounded-md px-3 py-2 text-sm bg-background"
                value={operation}
                onChange={(e) => {
                  setOperation(e.target.value as AuditOperation | '')
                  setPage(0)
                }}
              >
                <option value="">Toutes</option>
                <option value="INSERT">Création</option>
                <option value="UPDATE">Modification</option>
                <option value="DELETE">Suppression</option>
              </select>
            </div>
            <div>
              <Label htmlFor="record-filter">ID d'enregistrement (UUID)</Label>
              <div className="flex items-center gap-2 mt-1">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  id="record-filter"
                  placeholder="f0a1..."
                  value={recordId}
                  onChange={(e) => {
                    setRecordId(e.target.value.trim())
                    setPage(0)
                  }}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileSearch className="h-8 w-8 text-muted-foreground mx-auto" />
            <p className="mt-3 text-muted-foreground text-sm">
              Aucune entrée d'audit ne correspond aux filtres.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="pt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Horodatage</th>
                  <th className="pb-3 pr-4 font-medium">Table</th>
                  <th className="pb-3 pr-4 font-medium">Opération</th>
                  <th className="pb-3 pr-4 font-medium">Acteur</th>
                  <th className="pb-3 pr-4 font-medium">Record ID</th>
                  <th className="pb-3 pr-4 font-medium">Hash</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <AuditRow
                    key={r.id}
                    row={r}
                    expanded={expandedId === r.id}
                    onToggle={() => setExpandedId(expandedId === r.id ? null : r.id)}
                  />
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-4 mt-4 border-t">
              <p className="text-sm text-muted-foreground">
                {total} entrée{total > 1 ? 's' : ''} — page {page + 1} / {totalPages}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Précédent
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Suivant
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function ChainIntegrityBadge({ broken, loading }: { broken: boolean; loading: boolean }) {
  if (loading) return null
  if (broken) {
    return (
      <Badge variant="destructive" className="gap-1.5 py-1.5 px-3">
        <ShieldAlert className="h-3.5 w-3.5" />
        Chaîne compromise
      </Badge>
    )
  }
  return (
    <Badge variant="success" className="gap-1.5 py-1.5 px-3">
      <ShieldCheck className="h-3.5 w-3.5" />
      Chaîne intègre
    </Badge>
  )
}

function AuditRow({
  row,
  expanded,
  onToggle,
}: {
  row: AuditLogRow
  expanded: boolean
  onToggle: () => void
}) {
  const label = TABLE_LABELS[row.table_name] ?? row.table_name
  const date = new Date(row.occurred_at)
  const formatted = date.toLocaleString('fr-FR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  })

  return (
    <>
      <tr
        className="border-b last:border-b-0 cursor-pointer hover:bg-muted/50"
        onClick={onToggle}
      >
        <td className="py-3 pr-4 whitespace-nowrap">{formatted}</td>
        <td className="py-3 pr-4">{label}</td>
        <td className="py-3 pr-4">
          <Badge variant={OP_VARIANT[row.operation]}>{row.operation}</Badge>
        </td>
        <td className="py-3 pr-4 whitespace-nowrap text-muted-foreground">
          {row.actor_role ?? '—'}
        </td>
        <td className="py-3 pr-4">
          <code className="text-xs text-muted-foreground">
            {row.record_id ? row.record_id.slice(0, 8) : '—'}
          </code>
        </td>
        <td className="py-3 pr-4">
          <code className="text-xs text-muted-foreground">
            {row.hash.slice(0, 10)}…
          </code>
        </td>
      </tr>
      {expanded && (
        <tr className="border-b last:border-b-0 bg-muted/30">
          <td colSpan={6} className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <DiffPanel title="Avant" data={row.diff.before} />
              <DiffPanel title="Après" data={row.diff.after} />
            </div>
            <div className="mt-4 text-xs text-muted-foreground font-mono space-y-1">
              <div>record_id: {row.record_id}</div>
              <div>prev_hash: {row.prev_hash || '(genesis)'}</div>
              <div>hash: {row.hash}</div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

function DiffPanel({ title, data }: { title: string; data: Record<string, unknown> | null }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
        {title}
      </p>
      {data == null ? (
        <p className="text-sm text-muted-foreground italic">(vide)</p>
      ) : (
        <pre className="text-xs bg-background border rounded p-3 overflow-x-auto max-h-64">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  )
}
