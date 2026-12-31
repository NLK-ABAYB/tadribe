import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import type { Tables } from '@/types/supabase'
import { describeAlerts } from '../../../supabase/functions/alert-digest/alerts'

export { ALERT_KINDS, type Alert } from '../../../supabase/functions/alert-digest/alerts'

/** Under 'dashboard-stats', which every screen refreshes once something is dealt with. */
export function useAlerts() {
  return useQuery({
    queryKey: ['dashboard-stats', 'alerts'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('my_alerts')
      if (error) throw error
      return describeAlerts(data)
    },
    staleTime: 30_000,
  })
}

export type AlertPreferences = Pick<Tables<'alert_preferences'>, 'email_frequency' | 'muted'> & {
  days: Record<string, number>
}

export function useAlertPreferences(profileId: string) {
  return useQuery({
    queryKey: ['alert-preferences', profileId],
    queryFn: async (): Promise<AlertPreferences> => {
      const { data, error } = await supabase
        .from('alert_preferences')
        .select('email_frequency, muted, days')
        .eq('profile_id', profileId)
        .maybeSingle()
      if (error) throw error
      return data
        ? { ...data, days: data.days as Record<string, number> }
        : { email_frequency: 'jamais', muted: [], days: {} }
    },
  })
}

export function useSaveAlertPreferences(profileId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (preferences: AlertPreferences) => {
      const { error } = await supabase.from('alert_preferences').upsert({ ...preferences, profile_id: profileId })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alert-preferences'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats', 'alerts'] })
    },
  })
}
