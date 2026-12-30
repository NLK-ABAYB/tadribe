import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useAuthContext } from '@/features/auth/auth-context'
import type { CsvColumn } from '@/lib/csv'
import { toIsoDay } from '@/lib/dates'
import { downloadBlob } from '@/lib/download'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { TablesInsert } from '@/types/supabase'
import { companiesToCsv, contactsToCsv, planCompanyImport, planContactImport } from '../lib/csv-import'
import { fetchOpcos } from './use-opcos'
import type { COMPANY_COLUMNS, CONTACT_COLUMNS } from '../lib/csv-import'

type RecordOf<Columns> = Columns extends CsvColumn<infer Field>[] ? Record<Field, string> : never

const allCompanies = () =>
  fetchAll((from, to) => supabase.from('companies').select('*').order('name').order('id').range(from, to))
const allContacts = () =>
  fetchAll((from, to) => supabase.from('contacts').select('*').order('last_name').order('id').range(from, to))

async function download(name: string, build: () => Promise<string>) {
  try {
    downloadBlob(new Blob([await build()], { type: 'text/csv;charset=utf-8' }), `${name}-${toIsoDay(new Date())}.csv`)
  } catch {
    toast.error('L’export a échoué')
  }
}

export const exportCompanies = () => download('entreprises', async () => companiesToCsv(await allCompanies()))
export const exportContacts = () =>
  download('contacts', async () => {
    const [contacts, companies] = await Promise.all([allContacts(), allCompanies()])
    return contactsToCsv(contacts, companies)
  })

// One insert per import: either every line is saved or none.
export function useCsvImport() {
  const organizationId = useAuthContext().profile?.organization_id ?? ''
  const queryClient = useQueryClient()
  return {
    prepareCompanies: async (records: RecordOf<typeof COMPANY_COLUMNS>[]) => {
      const [companies, opcos] = await Promise.all([allCompanies(), fetchOpcos()])
      return planCompanyImport(records, companies, organizationId, opcos)
    },
    prepareContacts: async (records: RecordOf<typeof CONTACT_COLUMNS>[]) => {
      const [contacts, companies] = await Promise.all([allContacts(), allCompanies()])
      return planContactImport(records, contacts, companies, organizationId)
    },
    saveCompanies: async (rows: TablesInsert<'companies'>[]) => {
      const { error } = await supabase.from('companies').insert(rows)
      if (error) throw error
      await queryClient.invalidateQueries({ queryKey: ['companies'] })
    },
    saveContacts: async (rows: TablesInsert<'contacts'>[]) => {
      const { error } = await supabase.from('contacts').insert(rows)
      if (error) throw error
      await queryClient.invalidateQueries({ queryKey: ['contacts'] })
    },
  }
}
