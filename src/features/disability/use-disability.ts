import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

export type DisabilityPartner = Tables<'disability_partners'>

export const MISSIONS = {
  conseil: 'Conseille sur les aménagements',
  financement: 'Finance un aménagement ou du matériel',
  orientation: 'Accompagne ou oriente la personne',
  reconnaissance: 'Instruit la reconnaissance du handicap (RQTH)',
  sensibilisation: 'Forme ou sensibilise votre équipe',
} as const

const DIRECTORY = 'https://www.monparcourshandicap.gouv.fr/principaux-interlocuteurs'

/** Acteurs cités par le guide de lecture. Leurs coordonnées dépendent du territoire. */
export const SUGGESTED_PARTNERS: { name: string; missions: (keyof typeof MISSIONS)[]; notes: string; lookup: string }[] = [
  { name: 'Agefiph', missions: ['conseil', 'financement'], notes: 'Pour les salariés du privé et les demandeurs d’emploi.', lookup: 'https://www.agefiph.fr/annuaire' },
  { name: 'Ressource Handicap Formation', missions: ['conseil'], notes: 'Service de l’Agefiph qui aide à adapter un parcours de formation.', lookup: 'https://www.agefiph.fr/annuaire' },
  { name: 'Cap emploi', missions: ['orientation'], notes: '', lookup: DIRECTORY },
  { name: 'MDPH', missions: ['orientation', 'reconnaissance'], notes: '', lookup: DIRECTORY },
  { name: 'Fiphfp', missions: ['financement'], notes: 'Pour les agents du secteur public.', lookup: 'https://www.fiphfp.fr' },
]

export function useDisabilityPartners() {
  return useQuery({
    queryKey: ['disability-partners'],
    queryFn: async () => {
      const { data, error } = await supabase.from('disability_partners').select('*').order('is_active', { ascending: false }).order('name')
      if (error) throw error
      return data
    },
  })
}

export function useSaveDisabilityPartner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (partner: TablesInsert<'disability_partners'>) => {
      const { error } = await supabase.from('disability_partners').upsert(partner)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['disability-partners'] })
      queryClient.invalidateQueries({ queryKey: ['qualiopi-metrics'] })
    },
  })
}

/** Parcours en cours ou à venir des personnes qui ont signalé un handicap. Équipe seulement. */
export function useSupportedLearners() {
  return useQuery({
    queryKey: ['disability-learners'],
    queryFn: () =>
      fetchAll((from, to) =>
        supabase
          .from('enrollments')
          .select(
            'id, sessions (start_date, formations (title)), individual_adaptations (implemented_at, disability_partners (name)), beneficiaries!inner (id, first_name, last_name, beneficiary_private!inner (disability_consent))',
          )
          .eq('beneficiaries.beneficiary_private.has_disability', true)
          .in('status', ['pre_inscrit', 'en_attente_financement', 'confirme', 'en_formation'])
          .order('id')
          .range(from, to),
      ),
  })
}
