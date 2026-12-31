import type { ReactNode } from 'react'
import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { formatHours, type ProgramModule } from '@/features/catalogue/lib/program'
import { formatEuros } from '@/features/invoicing/lib/calculations'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { formatDay } from '@/lib/dates'
import type { Installment } from './installments'

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 85, fontSize: 10, fontFamily: 'Helvetica' },
  article: { marginBottom: 11 },
  title: { fontSize: 11, fontWeight: 'bold', marginBottom: 5 },
  text: { fontSize: 10, lineHeight: 1.4, marginBottom: 3 },
  row: { flexDirection: 'row', marginBottom: 3 },
  label: { width: '30%', fontWeight: 'bold' },
  value: { width: '70%', fontSize: 10, lineHeight: 1.3 },
  signatures: { flexDirection: 'row', marginTop: 16 },
  column: { width: '50%', paddingRight: 20 },
  line: { borderBottom: '1 solid #333', height: 60, justifyContent: 'flex-end', marginBottom: 5 },
  // Read to place the signature and its date; see request-signature/docusign.ts
  anchor: { fontSize: 6, color: '#ffffff' },
  formTitle: { fontSize: 14, fontWeight: 'bold', marginBottom: 10 },
  formLine: { marginBottom: 16 },
})

export interface ContractData {
  organization: PDFOrgInfo
  reference: string
  person: { name: string; address: string | null; email: string | null; phone: string | null }
  formation: {
    title: string
    category: string
    duration_hours: number | null
    objectives: string[]
    prerequisites: string | null
    teaching_methods: string | null
    assessment_methods: string | null
    /** Diplôme, titre ou certificat visé. */
    certification: string | null
    program: ProgramModule[]
  }
  session: { start_date: string; end_date: string; location: string; schedule: string[]; max_participants: number | null }
  trainer_credentials: string
  price: { ht: number; tva: number; ttc: number; rate: number }
  installments: Installment[]
  signed_remotely: boolean
  dropout_terms: string
  mediator: string | null
  legal_mentions: string | null
}

// Helvetica has no narrow no-break space.
const money = (amount: number) => formatEuros(amount).replace(/[\u00A0\u202F]/g, ' ')

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{children}</Text>
  </View>
)

const Article = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={styles.article}>
    <Text style={styles.title} minPresenceAhead={40}>{title}</Text>
    {children}
  </View>
)

export function ContractPDF({ data }: { data: ContractData }) {
  const { organization, person, formation, session, price } = data
  const days = data.signed_remotely ? 14 : 10

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader organization={organization} documentTitle="CONTRAT DE FORMATION" documentRef={data.reference} />

        <Article title="Entre">
          <Text style={styles.text}>
            {organization.name}, SIRET {organization.siret}
            {organization.nda ? `, déclaration d'activité n° ${organization.nda}` : ''}
            {organization.address ? `, ${organization.address}` : ''}, ci-après « l'organisme »,
          </Text>
          <Text style={styles.text}>
            et {person.name}
            {person.address ? `, ${person.address}` : ''}
            {person.email ? `, ${person.email}` : ''}
            {person.phone ? `, ${person.phone}` : ''}, ci-après « le stagiaire ».
          </Text>
        </Article>

        <Article title="1. Formation">
          <Row label="Intitulé">{formation.title}</Row>
          <Row label="Nature de l'action">{formation.category}</Row>
          {formation.duration_hours != null && <Row label="Durée">{formatHours(formation.duration_hours).replace(/[\u00A0\u202F]/g, ' ')}</Row>}
          <Row label="Dates">
            {session.start_date === session.end_date
              ? `Le ${formatDay(session.start_date)}`
              : `Du ${formatDay(session.start_date)} au ${formatDay(session.end_date)}`}
          </Row>
          {session.schedule.length > 0 && <Row label="Horaires">{session.schedule.join('\n')}</Row>}
          <Row label="Lieu">{session.location}</Row>
          {session.max_participants != null && <Row label="Effectif">{session.max_participants} personnes au maximum</Row>}
          <Row label="Prérequis">{formation.prerequisites || 'Aucun'}</Row>
        </Article>

        {formation.objectives.length > 0 && (
          <Article title="2. Objectifs">
            {formation.objectives.map((objective, i) => (
              <Text key={i} style={styles.text}>• {objective}</Text>
            ))}
          </Article>
        )}

        <Article title="3. Programme">
          {formation.program.length > 0 ? (
            formation.program.map((module, i) => (
              <View key={i} style={{ marginBottom: 4 }}>
                <Text style={{ fontWeight: 'bold' }} minPresenceAhead={30}>
                  {module.title}
                  {module.duration_hours ? ` (${formatHours(module.duration_hours).replace(/[\u00A0\u202F]/g, ' ')})` : ''}
                </Text>
                {module.content !== '' && <Text style={styles.text}>{module.content}</Text>}
              </View>
            ))
          ) : (
            <Text style={styles.text}>Le programme détaillé est joint au présent contrat.</Text>
          )}
        </Article>

        <Article title="4. Déroulement">
          <Row label="Moyens pédagogiques">{formation.teaching_methods || 'Décrits dans le programme'}</Row>
          <Row label="Évaluation">{formation.assessment_methods || 'Décrite dans le programme'}</Row>
          <Row label="À l'issue">
            {formation.certification
              ? `Présentation à la certification « ${formation.certification} » et attestation de fin de formation`
              : 'Attestation de fin de formation'}
          </Row>
          <Row label="Intervenants">{data.trainer_credentials}</Row>
        </Article>

        <Article title="5. Délai de rétractation">
          <Text style={styles.text}>
            Le stagiaire peut se rétracter sans motif et sans frais dans les {days} jours qui suivent la signature du contrat.
            {data.signed_remotely
              ? ' Il peut utiliser le formulaire joint ou toute autre déclaration écrite sans ambiguïté, envoyée à l\'organisme avant la fin du délai.'
              : ' Il en informe l\'organisme par lettre recommandée avec accusé de réception.'}{' '}
            Si le délai prend fin un samedi, un dimanche ou un jour férié, il est prolongé jusqu'au jour ouvrable suivant.
            Aucune somme ne peut être exigée du stagiaire avant la fin de ce délai.
          </Text>
        </Article>

        <Article title="6. Prix et paiement">
          {price.rate > 0 ? (
            <Row label="Prix">
              {money(price.ttc)} TTC ({money(price.ht)} HT, TVA {price.rate.toLocaleString('fr-FR')} % : {money(price.tva)})
            </Row>
          ) : (
            <Row label="Prix">{money(price.ttc)} net de taxe</Row>
          )}
          {data.installments.map((line, i) => (
            <Row key={i} label={`Échéance ${i + 1}`}>
              {formatDay(line.due_on)} : {money(line.amount)}
            </Row>
          ))}
          <Text style={styles.text}>
            Avant le début de la formation, le stagiaire ne verse pas plus de 30 % du prix. Une échéance qui tomberait avant la
            fin du délai de rétractation est reportée au lendemain de ce délai.
          </Text>
        </Article>

        <Article title="7. Interruption de la formation">
          <Text style={styles.text}>{data.dropout_terms}</Text>
          <Text style={styles.text}>
            Si le stagiaire est empêché de suivre la formation par un cas de force majeure dûment reconnu, il peut rompre le
            contrat. Seules les prestations effectivement dispensées sont alors dues, en proportion de leur valeur prévue au
            contrat. Si l'organisme cesse la formation avant son terme, il rembourse les sommes perçues pour les prestations non
            dispensées.
          </Text>
        </Article>

        <Article title="8. Litiges">
          <Text style={styles.text}>
            En cas de désaccord, les parties cherchent d'abord une solution amiable.
            {data.mediator
              ? ` Après une réclamation écrite restée sans réponse satisfaisante, le stagiaire peut saisir gratuitement le médiateur de la consommation : ${data.mediator}.`
              : ''}{' '}
            À défaut, le litige est porté devant le tribunal compétent.
          </Text>
        </Article>

        <View style={styles.signatures} wrap={false}>
          <View style={styles.column}>
            <View style={{ flexDirection: 'row' }}>
              <Text>Le stagiaire, le </Text>
              <Text style={styles.anchor}>/date_client/</Text>
            </View>
            <View style={styles.line}>
              <Text style={styles.anchor}>/sig_client/</Text>
            </View>
            <Text>{person.name}</Text>
          </View>
          <View style={styles.column}>
            <View style={{ flexDirection: 'row' }}>
              <Text>Pour l'organisme, le </Text>
              <Text style={styles.anchor}>/date_organisme/</Text>
            </View>
            <View style={styles.line}>
              <Text style={styles.anchor}>/sig_organisme/</Text>
            </View>
            <Text>{organization.name}</Text>
          </View>
        </View>

        <PDFFooter organization={organization} docType="contrat" legalMentions={data.legal_mentions} />
      </Page>

      {data.signed_remotely && (
        <Page size="A4" style={styles.page}>
          <Text style={styles.formTitle}>Formulaire de rétractation</Text>
          <Text style={{ ...styles.text, marginBottom: 20 }}>
            Complétez et renvoyez ce formulaire uniquement si vous souhaitez vous rétracter du contrat.
          </Text>
          <Text style={styles.formLine}>
            À l'attention de {[organization.name, organization.address, organization.email].filter(Boolean).join(', ')} :
          </Text>
          <Text style={styles.formLine}>
            Je vous notifie par la présente ma rétractation du contrat n° {data.reference}, portant sur la formation «{' '}
            {formation.title} ».
          </Text>
          <Text style={styles.formLine}>Contrat signé le :</Text>
          <Text style={styles.formLine}>Nom : {person.name}</Text>
          <Text style={styles.formLine}>Adresse : {person.address ?? ''}</Text>
          <Text style={styles.formLine}>Date :</Text>
          <Text style={styles.formLine}>Signature (uniquement en cas d'envoi sur papier) :</Text>
          <PDFFooter organization={organization} docType="contrat" legalMentions={data.legal_mentions} />
        </Page>
      )}
    </Document>
  )
}
