import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { fetchAll } from '@/lib/fetch-all'
import { supabase } from '@/lib/supabase'
import type { Tables, TablesInsert } from '@/types/supabase'

type Payment = Tables<'payments'>

export function usePayments(invoiceId: string | undefined) {
  return useQuery({
    queryKey: ['payments', invoiceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('invoice_id', invoiceId!)
        .order('payment_date', { ascending: false })
      if (error) throw error
      return data as Payment[]
    },
    enabled: !!invoiceId,
  })
}

export interface PaymentWithInvoice extends Payment {
  invoices: { invoice_number: string; invoice_type: string | null; recipient_name: string } | null
}

export function useAllPayments(year: number) {
  return useQuery({
    queryKey: ['payments', 'year', year],
    queryFn: () =>
      fetchAll<PaymentWithInvoice>((from, to) =>
        supabase
          .from('payments')
          .select('*, invoices:invoice_id (invoice_number, invoice_type, recipient_name)')
          .gte('payment_date', `${year}-01-01`)
          .lte('payment_date', `${year}-12-31`)
          .order('payment_date', { ascending: false })
          .order('id')
          .range(from, to),
      ),
  })
}

export function useCreatePayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payment: TablesInsert<'payments'>) => {
      const { data, error } = await supabase
        .from('payments')
        .insert(payment)
        .select()
        .single()
      if (error) throw error
      return data as Payment
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
    },
  })
}
