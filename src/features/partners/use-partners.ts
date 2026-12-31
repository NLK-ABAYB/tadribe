import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type Partnership = Tables<'partnerships'>
export type PartnerExchange = Tables<'partner_exchanges'>
export type PartnershipWithExchanges = Partnership & { partner_exchanges: PartnerExchange[] }

export const PARTNER_KINDS = {
  entreprise: 'Entreprise',
  branche: 'Branche professionnelle ou OPCO',
  emploi: 'Acteur de l’emploi',
  enseignement: 'Établissement d’enseignement',
  collectivite: 'Collectivité',
  autre: 'Autre',
} as const

export const CONTRIBUTIONS = {
  accueil: 'Accueille des apprentis ou des stagiaires',
  conception: 'Aide à concevoir les formations',
  jury: 'Participe aux jurys',
  intervention: 'Intervient devant les apprenants',
  insertion: 'Recrute ou aide à trouver un emploi',
} as const

export const EXCHANGE_KINDS = {
  comite: 'Comité de pilotage',
  reunion: 'Réunion',
  visite: 'Visite',
  echange: 'Appel ou message',
} as const

export function usePartnerships() {
  return useQuery({
    queryKey: ['partnerships'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase.from('partnerships').select('*, partner_exchanges (*)').order('name').order('id').range(from, to),
      ),
  })
}

/** Entreprises qui emploient un apprenti en cours de parcours. */
export function useHostCompanies() {
  return useQuery({
    queryKey: ['partnerships', 'hosts'],
    queryFn: async () => {
      const rows = await fetchAll((from, to) =>
        supabase
          .from('enrollments')
          .select('companies:company_id!inner (id, name), beneficiaries:beneficiary_id!inner (is_apprentice)')
          .eq('beneficiaries.is_apprentice', true)
          .in('status', ['confirme', 'en_formation'])
          .order('id')
          .range(from, to),
      )
      return [...new Map(rows.map((row) => [row.companies.id, row.companies])).values()].sort((a, b) =>
        a.name.localeCompare(b.name, 'fr'),
      )
    },
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['partnerships'] })
    queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
  }
}

export function useSavePartnership() {
  return useMutation({
    mutationFn: async (partnership: TablesInsert<'partnerships'>) => {
      const { error } = await supabase.from('partnerships').upsert(partnership)
      if (error) throw error
    },
    onSuccess: useRefresh(),
  })
}

export function useSaveExchange() {
  return useMutation({
    mutationFn: async (exchange: TablesInsert<'partner_exchanges'>) => {
      const { error } = await supabase.from('partner_exchanges').upsert(exchange)
      if (error) throw error
    },
    onSuccess: useRefresh(),
  })
}
