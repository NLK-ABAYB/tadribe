import { useQuery, useMutation } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'

export interface SlotSigningEnrollment {
  id: string
  first_name: string | null
  last_name: string | null
  already_signed: boolean
}

export interface SlotSigningInfo {
  slot: {
    id: string
    slot_date: string
    start_time: string
    end_time: string
    period: 'matin' | 'apres_midi' | 'journee' | null
    topic: string | null
  }
  session: { id: string; code: string | null }
  formation: { title: string }
  organization: { name: string }
  enrollments: SlotSigningEnrollment[]
}

interface ErrorResponse {
  error: string
}

export function useSlotSigningInfo(token: string | null | undefined) {
  return useQuery({
    queryKey: ['slot-signing', token],
    queryFn: async (): Promise<SlotSigningInfo | null> => {
      const { data, error } = await supabase.rpc('get_slot_signing_info', { token: token! })
      if (error) throw error
      const parsed = data as unknown as SlotSigningInfo | ErrorResponse | null
      if (!parsed) return null
      if ('error' in parsed) return null
      return parsed
    },
    enabled: !!token,
  })
}

export function useClaimSlotSignature() {
  return useMutation({
    mutationFn: async ({
      token,
      enrollmentId,
      signatureData,
    }: {
      token: string
      enrollmentId: string
      signatureData: string
    }): Promise<string> => {
      const { data, error } = await supabase.rpc('claim_slot_signature', {
        token,
        enrollment: enrollmentId,
        sig_data: signatureData,
      })
      if (error) throw error
      return data as string
    },
  })
}
