import { FunctionsHttpError } from '@supabase/supabase-js'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export type InviteRole = 'apprenant' | 'apprenti' | 'entreprise' | 'gestionnaire' | 'commercial' | 'formateur'

export interface InviteUserArgs {
  email: string
  role: InviteRole
  /** Beneficiary, contact or trainer to link. Not used for a colleague. */
  target_id?: string
  first_name?: string
  last_name?: string
}

interface InviteUserResponse {
  ok: boolean
  user_id: string
  already_invited: boolean
}

export function useInviteUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (args: InviteUserArgs): Promise<InviteUserResponse> => {
      const { data, error } = await supabase.functions.invoke<InviteUserResponse>(
        'invite-user',
        { body: args },
      )
      if (error instanceof FunctionsHttpError && error.context.status === 409) {
        throw new Error((await error.context.json()).error)
      }
      if (error) throw new Error('L’invitation n’a pas pu être envoyée')
      if (!data?.ok) throw new Error('Invitation failed')
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['beneficiaries'] })
      queryClient.invalidateQueries({ queryKey: ['contacts'] })
      queryClient.invalidateQueries({ queryKey: ['trainers'] })
      queryClient.invalidateQueries({ queryKey: ['team-members'] })
    },
  })
}
