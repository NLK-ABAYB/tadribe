import { pdf } from '@react-pdf/renderer'
import { readOrgSettings, toPDFOrgInfo } from '@/features/shared/pdf/org-info'
import { ACTION_CATEGORIES } from '@/lib/constants'
import type { Tables } from '@/types/supabase'
import type { CertificateWithRelations } from '../hooks/use-certificates'
import { CertificatePDF } from '../templates/CertificatePDF'

export function certificateBlob(certificate: CertificateWithRelations, organization: Tables<'organizations'>): Promise<Blob> {
  const { beneficiaries: learner, sessions: session } = certificate.enrollments
  const formation = session?.formations
  return pdf(
    <CertificatePDF
      data={{
        type: certificate.certificate_type === 'attestation' ? 'attestation' : 'realisation',
        organization: toPDFOrgInfo(organization),
        beneficiary: { first_name: learner?.first_name ?? '', last_name: learner?.last_name ?? '' },
        formation: {
          title: formation?.title ?? certificate.title,
          category: formation ? ACTION_CATEGORIES[formation.category] : null,
          planned_hours: formation?.duration_hours ?? null,
        },
        duration_hours: certificate.duration_hours,
        start_date: certificate.start_date ?? session?.start_date ?? null,
        end_date: certificate.end_date ?? session?.end_date ?? null,
        issued_date: certificate.issued_date,
        objectives_achieved: certificate.objectives_achieved ?? [],
        objectives_pending: certificate.objectives_pending ?? [],
        assessment_result: certificate.assessment_result,
        legalMentions: readOrgSettings(organization.settings).legal_mentions ?? null,
      }}
    />,
  ).toBlob()
}

export function certificateFilename(certificate: CertificateWithRelations): string {
  const kind = certificate.certificate_type === 'attestation' ? 'attestation' : 'certificat'
  return `${kind}-${certificate.enrollments.beneficiaries?.last_name ?? 'formation'}.pdf`
}
