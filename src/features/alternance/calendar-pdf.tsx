import { pdf } from '@react-pdf/renderer'
import { toPDFOrgInfo } from '@/features/shared/pdf/org-info'
import type { Tables } from '@/types/supabase'
import type { AlternanceCalendar } from './calendar'
import { CalendarPDF } from './CalendarPDF'

export const calendarBlob = (
  organization: Tables<'organizations'>,
  data: { formation: string; start: string; end: string; calendar: AlternanceCalendar },
): Promise<Blob> => pdf(<CalendarPDF organization={toPDFOrgInfo(organization)} {...data} />).toBlob()
