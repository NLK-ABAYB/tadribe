import { pdf } from '@react-pdf/renderer'
import { readProgram } from '@/features/catalogue/lib/program'
import { formatAddress, readOrgSettings, toPDFOrgInfo } from '@/features/shared/pdf/org-info'
import { addressLine } from '@/features/welcome/address'
import { scheduleLines } from '@/features/welcome/schedule'
import { ACTION_CATEGORIES } from '@/lib/constants'
import type { Tables } from '@/types/supabase'
import { ContractPDF } from './ContractPDF'
import { readInstallments } from './installments'
import type { ContractSource, TrainingContract } from './use-contract'

export function contractBlob(
  contract: TrainingContract,
  { beneficiaries: person, sessions: session }: ContractSource,
  organization: Tables<'organizations'>,
): Promise<Blob> {
  const { formations: formation } = session
  const ht = Math.round((contract.price_ttc / (1 + contract.tva_rate / 100)) * 100) / 100
  return pdf(
    <ContractPDF
      data={{
        organization: toPDFOrgInfo(organization),
        reference: contract.reference,
        person: {
          name: `${person.first_name} ${person.last_name}`,
          address: formatAddress(person.address),
          email: person.email,
          phone: person.phone,
        },
        formation: {
          ...formation,
          category: ACTION_CATEGORIES[formation.category],
          objectives: formation.objectives ?? [],
          certification: formation.certifications && `${formation.certifications.title} (${formation.certifications.code})`,
          program: readProgram(formation.program_content),
        },
        session: {
          ...session,
          location: session.is_remote ? 'À distance' : (addressLine(session.locations) ?? 'Communiqué avec la convocation'),
          schedule: scheduleLines(session.session_slots),
        },
        trainer_credentials: contract.trainer_credentials,
        price: { ht, tva: contract.price_ttc - ht, ttc: contract.price_ttc, rate: contract.tva_rate },
        installments: readInstallments(contract.installments),
        signed_remotely: contract.signed_remotely,
        dropout_terms: contract.dropout_terms,
        mediator: contract.mediator,
        legal_mentions: readOrgSettings(organization.settings).legal_mentions ?? null,
      }}
    />,
  ).toBlob()
}
