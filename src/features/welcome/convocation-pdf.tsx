import { pdf } from '@react-pdf/renderer'
import { ConvocationPDF } from '@/features/documents/templates/ConvocationPDF'
import { toPDFOrgInfo } from '@/features/shared/pdf/org-info'
import { toIsoDay } from '@/lib/dates'
import { addressLine } from './address'
import { scheduleLines } from './schedule'
import type { PublicWelcome } from './use-welcome'

type ConvocationSource = Pick<
  PublicWelcome,
  'beneficiary' | 'organization' | 'formation' | 'session' | 'location' | 'trainer' | 'slots'
>

export function convocationBlob(source: ConvocationSource): Promise<Blob> {
  const { beneficiary, organization, formation, session, location, trainer, slots } = source
  return pdf(
    <ConvocationPDF
      data={{
        organization: toPDFOrgInfo(organization),
        beneficiary,
        formation: { ...formation, objectives: formation.objectives ?? [] },
        session: {
          ...session,
          is_remote: session.is_remote ?? false,
          location: addressLine(location) ?? '—',
          schedule: scheduleLines(slots),
        },
        trainer,
        issued_date: toIsoDay(new Date()),
        legalMentions: organization.legal_mentions,
      }}
    />,
  ).toBlob()
}
