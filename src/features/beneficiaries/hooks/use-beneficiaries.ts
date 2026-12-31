import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '@/types/supabase'

/**
 * Handicap et notes internes sont dans beneficiary_private : une entreprise lit les lignes
 * de ses salariés dans beneficiaries, elle ne doit jamais y trouver ces informations.
 */
const PRIVATE_FIELDS = ['has_disability', 'disability_details', 'disability_consent', 'notes'] as const
type PrivateField = (typeof PRIVATE_FIELDS)[number]
type PrivateData = Pick<Tables<'beneficiary_private'>, PrivateField>

export type Beneficiary = Omit<Tables<'beneficiaries'>, PrivateField> & PrivateData
type WithRelations = Beneficiary & {
  companies: { name: string } | null
  tutor: { first_name: string; last_name: string; email: string | null; phone: string | null } | null
}

const COLUMNS = `
  *,
  companies:company_id (name),
  tutor:tutor_contact_id (first_name, last_name, email, phone),
  beneficiary_private (has_disability, disability_details, disability_consent, notes)
`

const NOTHING: PrivateData = { has_disability: false, disability_details: null, disability_consent: false, notes: null }

function flatten(row: unknown): WithRelations {
  const { beneficiary_private, ...beneficiary } = row as WithRelations & { beneficiary_private: PrivateData | null }
  return { ...beneficiary, ...(beneficiary_private ?? NOTHING) }
}

function split<T extends Partial<PrivateData>>(values: T) {
  const own = { ...values } as Omit<T, PrivateField> & Partial<PrivateData>
  const confidential: Partial<PrivateData> = {}
  for (const field of PRIVATE_FIELDS) {
    if (field in own) Object.assign(confidential, { [field]: own[field] })
    delete own[field]
  }
  return { own: own as Omit<T, PrivateField>, confidential }
}

async function savePrivate({ id, organization_id }: Tables<'beneficiaries'>, confidential: Partial<PrivateData>) {
  if (Object.keys(confidential).length === 0) return
  const { error } = await supabase.from('beneficiary_private').upsert({
    ...confidential,
    has_disability: confidential.has_disability ?? false,
    disability_consent: confidential.disability_consent ?? false,
    id,
    organization_id,
  })
  if (error) throw error
}

export function useBeneficiaries() {
  return useQuery({
    queryKey: ['beneficiaries'],
    queryFn: async () => {
      const { data, error } = await supabase.from('beneficiaries').select(COLUMNS).order('last_name')
      if (error) throw error
      return data.map(flatten)
    },
  })
}

export function useBeneficiary(id: string | undefined) {
  return useQuery({
    queryKey: ['beneficiaries', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('beneficiaries').select(COLUMNS).eq('id', id!).single()
      if (error) throw error
      return flatten(data)
    },
    enabled: !!id,
  })
}

export function useCreateBeneficiary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (beneficiary: Omit<TablesInsert<'beneficiaries'>, PrivateField> & Partial<PrivateData>) => {
      const { own, confidential } = split(beneficiary)
      const { data, error } = await supabase.from('beneficiaries').insert(own).select().single()
      if (error) throw error
      await savePrivate(data, confidential)
      return data
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
  })
}

/** Les champs confidentiels s'enregistrent ensemble : envoyer les quatre, ou aucun. */
export function useUpdateBeneficiary() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Omit<TablesUpdate<'beneficiaries'>, PrivateField> & Partial<PrivateData> & { id: string }) => {
      const { own, confidential } = split(updates)
      const { data, error } = await supabase.from('beneficiaries').update(own).eq('id', id).select().single()
      if (error) throw error
      await savePrivate(data, confidential)
      return data
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['beneficiaries'] }),
  })
}
