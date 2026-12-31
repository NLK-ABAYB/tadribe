import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Json, Tables } from '@/types/supabase'
import type { Installment } from './installments'

export type TrainingContract = Tables<'training_contracts'>
export type ContractInvoice = Pick<Tables<'invoices'>, 'id' | 'invoice_number' | 'status' | 'contract_installment'>

export function useContract(enrollmentId: string) {
  return useQuery({
    queryKey: ['training-contracts', enrollmentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('training_contracts')
        .select('*, invoices (id, invoice_number, status, contract_installment)')
        .eq('enrollment_id', enrollmentId)
        .maybeSingle()
      if (error) throw error
      return data as (TrainingContract & { invoices: ContractInvoice[] }) | null
    },
  })
}

export interface ContractSource {
  beneficiaries: Pick<Tables<'beneficiaries'>, 'first_name' | 'last_name' | 'email' | 'phone' | 'address'>
  sessions: Pick<Tables<'sessions'>, 'code' | 'start_date' | 'end_date' | 'is_remote' | 'max_participants'> & {
    trainers: Pick<Tables<'trainers'>, 'first_name' | 'last_name' | 'specialties'> | null
    locations: { name: string; address: Json | null } | null
    session_slots: Pick<Tables<'session_slots'>, 'slot_date' | 'start_time' | 'end_time'>[]
    formations: Tables<'formations'> & { certifications: { title: string; code: string } | null }
  }
}

/** Ce que le contrat reprend de la fiche du bénéficiaire, de la session et de la formation. */
export function useContractSource(enrollmentId: string) {
  return useQuery({
    queryKey: ['enrollments', enrollmentId, 'contract-source'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
          beneficiaries:beneficiary_id (first_name, last_name, email, phone, address),
          sessions:session_id (
            code, start_date, end_date, is_remote, max_participants,
            trainers:trainer_id (first_name, last_name, specialties),
            locations:location_id (name, address),
            session_slots (slot_date, start_time, end_time),
            formations:formation_id (*, certifications:certification_id (title, code))
          )
        `)
        .eq('id', enrollmentId)
        .order('slot_date', { referencedTable: 'sessions.session_slots' })
        .order('start_time', { referencedTable: 'sessions.session_slots' })
        .single()
      if (error) throw error
      return data as unknown as ContractSource
    },
  })
}

/** Les clauses du dernier contrat, reprises dans le suivant. */
export function useLastClauses(enabled: boolean) {
  return useQuery({
    queryKey: ['training-contracts', 'last-clauses'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('training_contracts')
        .select('dropout_terms, mediator')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export type ContractInput = Pick<
  TrainingContract,
  'price_ttc' | 'tva_rate' | 'signed_remotely' | 'trainer_credentials' | 'dropout_terms' | 'mediator'
> & { installments: Installment[] }

export function useSaveContract(enrollmentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (contract: ContractInput) => {
      const { error } = await supabase.rpc('save_training_contract', {
        p_enrollment_id: enrollmentId,
        p_contract: contract as unknown as Json,
      })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['training-contracts'] }),
  })
}

export function useInvoiceInstallment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ contractId, number }: { contractId: string; number: number }) => {
      const { data, error } = await supabase.rpc('invoice_contract_installment', {
        p_contract_id: contractId,
        p_number: number,
      })
      if (error) throw error
      return data
    },
    onSuccess: () => {
      for (const key of ['training-contracts', 'invoices', 'dashboard-stats']) {
        queryClient.invalidateQueries({ queryKey: [key] })
      }
    },
  })
}
