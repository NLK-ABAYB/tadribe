import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

type Reminder = Tables<'payment_reminders'>

export function useReminders(invoiceId: string) {
  return useQuery({
    queryKey: ['payment-reminders', invoiceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_reminders')
        .select('*')
        .eq('invoice_id', invoiceId)
        .order('sent_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

/** Latest reminder of each invoice, by invoice id. */
export function useLastReminders() {
  return useQuery({
    queryKey: ['payment-reminders', 'last'],
    queryFn: async () => {
      const reminders = await fetchAll<Reminder>((from, to) =>
        supabase.from('payment_reminders').select('*').order('sent_at').order('id').range(from, to),
      )
      const last: Partial<Record<string, Reminder>> = {}
      for (const reminder of reminders) last[reminder.invoice_id] = reminder
      return last
    },
  })
}

export function useCreateReminder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (reminder: TablesInsert<'payment_reminders'>) => {
      const { error } = await supabase.from('payment_reminders').insert(reminder)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-reminders'] })
    },
  })
}

/** Billing address first, then the general one of the company. */
export function useInvoiceRecipient(companyId: string | null) {
  return useQuery({
    queryKey: ['invoice-recipient', companyId],
    queryFn: async () => {
      const [company, contacts] = await Promise.all([
        supabase.from('companies').select('email').eq('id', companyId!).maybeSingle(),
        supabase.from('contacts').select('email, contact_type').eq('company_id', companyId!).not('email', 'is', null),
      ])
      if (company.error) throw company.error
      if (contacts.error) throw contacts.error
      const billing = contacts.data.find((c) => /factur|compta/i.test(String(c.contact_type ?? '')))
      return billing?.email ?? company.data?.email ?? contacts.data[0]?.email ?? null
    },
    enabled: !!companyId,
  })
}
