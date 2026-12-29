import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import { CERTIFICATE_TYPES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 90, fontSize: 10, fontFamily: 'Helvetica' },
  subtitle: { fontSize: 11, textAlign: 'center', marginBottom: 20, color: '#555' },
  body: { marginTop: 10 },
  bold: { fontWeight: 'bold' },
  section: { marginBottom: 14 },
  row: { flexDirection: 'row', marginBottom: 6 },
  label: { width: '35%', fontWeight: 'bold' },
  value: { width: '65%' },
  certify: { fontSize: 11, textAlign: 'center', marginTop: 16, marginBottom: 20, lineHeight: 1.5 },
  signatureBlock: { marginTop: 30, alignItems: 'flex-end' },
  signatureLine: { borderBottom: '1 solid #333', width: 200, marginTop: 30, marginBottom: 5 },
  objectivesList: { marginLeft: 15, marginTop: 5 },
})

interface CertificateData {
  type: keyof typeof CERTIFICATE_TYPES
  organization: PDFOrgInfo
  beneficiary: { first_name: string; last_name: string }
  formation: { title: string; category: string | null; planned_hours: number | null }
  /** Hours actually attended. */
  duration_hours: number | null
  start_date: string | null
  end_date: string | null
  issued_date: string
  objectives_achieved: string[]
  objectives_pending: string[]
  assessment_result: string | null
  legalMentions?: string | null
}

const hours = (value: number) => `${value.toLocaleString('fr-FR')} h`

export function CertificatePDF({ data }: { data: CertificateData }) {
  const rows: [string, string][] = [
    ['Intitulé :', data.formation.title],
    ...(data.formation.category ? [['Nature de l\'action :', data.formation.category] as [string, string]] : []),
    ['Dates :', `du ${formatDay(data.start_date)} au ${formatDay(data.end_date)}`],
    ...(data.formation.planned_hours !== null
      ? [['Durée prévue :', hours(data.formation.planned_hours)] as [string, string]]
      : []),
    ...(data.duration_hours !== null ? [['Durée suivie :', hours(data.duration_hours)] as [string, string]] : []),
  ]

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader organization={data.organization} documentTitle={CERTIFICATE_TYPES[data.type].toUpperCase()} />
        <Text style={styles.subtitle}>Article L. 6353-1 du Code du travail</Text>

        <View style={styles.body}>
          <Text style={styles.certify}>
            Je soussigné(e), représentant de l'organisme de formation{'\n'}
            <Text style={styles.bold}>{data.organization.name}</Text>{'\n'}
            atteste que
          </Text>

          <View style={styles.section}>
            <View style={styles.row}>
              <Text style={styles.label}>Bénéficiaire :</Text>
              <Text style={styles.value}>{data.beneficiary.first_name} {data.beneficiary.last_name}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <Text style={{ marginBottom: 5 }}>a suivi l'action de formation suivante :</Text>
            {rows.map(([label, value]) => (
              <View key={label} style={styles.row}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.value}>{value}</Text>
              </View>
            ))}
          </View>

          <ObjectivesList title="Objectifs atteints" objectives={data.objectives_achieved} />
          <ObjectivesList title="Objectifs non atteints à ce jour" objectives={data.objectives_pending} />
          {data.assessment_result && (
            <View style={styles.section}>
              <Text style={styles.bold}>Résultat de l'évaluation des acquis :</Text>
              <Text style={{ marginTop: 5 }}>{data.assessment_result}</Text>
            </View>
          )}
        </View>

        <View style={styles.signatureBlock} wrap={false}>
          <Text>Fait le {formatDay(data.issued_date)}</Text>
          <Text style={{ marginTop: 5 }}>Pour l'organisme de formation,</Text>
          <View style={styles.signatureLine} />
          <Text>Cachet et signature</Text>
        </View>

        <PDFFooter organization={data.organization} docType="certificat" legalMentions={data.legalMentions ?? null} />
      </Page>
    </Document>
  )
}

function ObjectivesList({ title, objectives }: { title: string; objectives: string[] }) {
  if (objectives.length === 0) return null
  return (
    <View style={styles.section}>
      <Text style={styles.bold}>{title} :</Text>
      <View style={styles.objectivesList}>
        {objectives.map((objective, i) => <Text key={i}>• {objective}</Text>)}
      </View>
    </View>
  )
}
