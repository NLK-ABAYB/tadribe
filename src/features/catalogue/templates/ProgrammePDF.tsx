import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'
import { FORMATION_MODALITIES } from '@/lib/constants'
import type { Tables } from '@/types/supabase'
import { formatHours, type ProgramModule } from '../lib/program'

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 90, fontSize: 10, fontFamily: 'Helvetica' },
  body: { fontSize: 10, lineHeight: 1.4 },
  title: { fontSize: 16, fontFamily: 'Helvetica-Bold', marginBottom: 12 },
  section: { marginBottom: 12 },
  heading: { fontSize: 11, fontFamily: 'Helvetica-Bold', marginBottom: 4, color: '#1E3A5F' },
  module: { marginBottom: 8, paddingLeft: 8, borderLeft: '2 solid #ddd' },
  moduleHead: { flexDirection: 'row', justifyContent: 'space-between' },
  moduleTitle: { fontFamily: 'Helvetica-Bold', flex: 1, paddingRight: 10 },
})

interface ProgrammePDFProps {
  organization: PDFOrgInfo
  formation: Tables<'formations'>
  modules: ProgramModule[]
  legalMentions?: string | null
}

/** Helvetica has no glyph for the narrow spaces used by French number formatting. */
const plainSpaces = (text: string) => text.replace(/[\u202f\u00a0]/g, ' ')

export function ProgrammePDF({ organization, formation, modules, legalMentions }: ProgrammePDFProps) {
  const modality = FORMATION_MODALITIES[formation.modality as keyof typeof FORMATION_MODALITIES] ?? formation.modality
  const price = formation.price_ht
    ? `${plainSpaces(formation.price_ht.toLocaleString('fr-FR', { minimumFractionDigits: 2 }))} euros HT`
    : null
  const duration = [
    formation.duration_hours && plainSpaces(formatHours(formation.duration_hours)),
    formation.duration_days && `${formation.duration_days} jour(s)`,
  ].filter(Boolean)

  const before: [string, string | null][] = [
    ['Public visé', formation.target_audience],
    ['Prérequis', formation.prerequisites || 'Aucun'],
    ['Durée', duration.join(' - ') || null],
    ['Modalité', modality],
  ]
  const after: [string, string | null][] = [
    ['Méthodes pédagogiques', formation.teaching_methods],
    ["Modalités d'évaluation", formation.assessment_methods],
    ["Délai et modalités d'accès", formation.access_delay],
    ['Accessibilité aux personnes handicapées', formation.accessibility],
    ['Tarif', price],
  ]
  const renderSections = (sections: [string, string | null][]) =>
    sections
      .filter(([, text]) => text)
      .map(([label, text]) => (
        <View key={label} style={styles.section} wrap={false}>
          <Text style={styles.heading}>{label}</Text>
          <Text>{text}</Text>
        </View>
      ))

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader
          organization={organization}
          documentTitle="PROGRAMME DE FORMATION"
          documentRef={[formation.code, `version ${formation.version ?? 1}`].filter(Boolean).join(' - ')}
        />
        <View style={styles.body}>
          <Text style={styles.title}>{formation.title}</Text>

          {!!formation.objectives?.length && (
            <View style={styles.section}>
              <Text style={styles.heading}>Objectifs pédagogiques</Text>
              {formation.objectives.map((objective, index) => (
                <Text key={index}>• {objective}</Text>
              ))}
            </View>
          )}
          {renderSections(before)}

          {modules.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.heading}>Contenu</Text>
              {modules.map((module, index) => (
                <View key={index} style={styles.module}>
                  <View style={styles.moduleHead}>
                    <Text style={styles.moduleTitle}>
                      {index + 1}. {module.title}
                    </Text>
                    {module.duration_hours !== null && <Text>{plainSpaces(formatHours(module.duration_hours))}</Text>}
                  </View>
                  {module.content !== '' && <Text>{module.content}</Text>}
                </View>
              ))}
            </View>
          )}
          {renderSections(after)}
        </View>

        <PDFFooter organization={organization} docType="programme" legalMentions={legalMentions} />
      </Page>
    </Document>
  )
}
