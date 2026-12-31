import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'
import { STATUS_LABELS, statusOf, type CriterionSummary, type Indicator } from '../lib/scoring'

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 130, fontSize: 9.5, fontFamily: 'Helvetica' },
  subtitle: { fontSize: 11, textAlign: 'center', marginBottom: 20, color: '#555' },
  globalScore: {
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333',
    borderStyle: 'solid',
    padding: 16,
  },
  globalLabel: { fontSize: 11, color: '#555', textAlign: 'center' },
  globalValue: { fontSize: 42, fontWeight: 'bold', textAlign: 'center', marginVertical: 4 },
  globalVerdict: { fontSize: 11, textAlign: 'center', fontStyle: 'italic' },

  criterionBlock: { marginBottom: 14 },
  criterionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    borderBottomStyle: 'solid',
    marginBottom: 6,
  },
  criterionTitle: { fontSize: 11, fontWeight: 'bold' },
  criterionScore: { fontSize: 11, fontWeight: 'bold' },

  indRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
    borderBottomStyle: 'solid',
  },
  indId: { width: 36, fontWeight: 'bold' },
  indTitle: { flex: 1 },
  indEvidence: { color: '#666', fontSize: 8.5, marginTop: 1 },
  indScore: { width: 60, textAlign: 'right' },
  indBadge: { width: 70, textAlign: 'right', fontSize: 8.5, fontWeight: 'bold' },

  actionsBlock: { marginTop: 16 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    borderBottomStyle: 'solid',
  },
  action: { marginBottom: 6, paddingLeft: 10 },
  actionTitle: { fontSize: 9.5, fontWeight: 'bold' },
  actionBullet: { fontSize: 9, color: '#333', marginTop: 1 },

  disclaimer: { fontSize: 8, color: '#888', marginTop: 20, fontStyle: 'italic', lineHeight: 1.4 },
})

const STATUS_COLORS = {
  conforme: '#16a34a',
  partiel: '#ea580c',
  non_conforme: '#dc2626',
  a_evaluer: '#92400e',
  non_applicable: '#666',
  masque: '#666',
}

export interface AuditReportPDFData {
  organization: PDFOrgInfo
  generatedAt: string
  globalScore: number
  verdict: string
  criteria: CriterionSummary[]
  topActions: Indicator[] // top 5 indicators by weighted gain
  legalMentions?: string | null
}

function IndicatorLine({ ind }: { ind: Indicator }) {
  return (
    <View style={styles.indRow} wrap={false}>
      <Text style={styles.indId}>#{ind.id}</Text>
      <View style={styles.indTitle}>
        <Text>{ind.title}</Text>
        <Text style={styles.indEvidence}>
          {ind.source === 'organisme' && ind.assessment?.evidence
            ? `Évaluation de l'organisme : ${ind.assessment.evidence}`
            : ind.evidence}
        </Text>
      </View>
      <Text style={styles.indScore}>
        {['a_evaluer', 'non_applicable', 'masque'].includes(ind.status) ? '' : `${ind.score}%`}
      </Text>
      <Text style={[styles.indBadge, { color: STATUS_COLORS[ind.status] }]}>
        {STATUS_LABELS[ind.status]}
      </Text>
    </View>
  )
}

export function AuditReportPDF({ data }: { data: AuditReportPDFData }) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader
          organization={data.organization}
          documentTitle="RAPPORT D'AUDIT INTERNE QUALIOPI"
          documentRef={`AUDIT-${new Date(data.generatedAt).toISOString().slice(0, 10)}`}
        />
        <Text style={styles.subtitle}>
          Référentiel National Qualité — 7 critères, 33 indicateurs, version de novembre 2026
        </Text>

        <View style={styles.globalScore}>
          <Text style={styles.globalLabel}>Score global de conformité</Text>
          <Text style={[styles.globalValue, { color: STATUS_COLORS[statusOf(data.globalScore)] }]}>
            {data.globalScore}%
          </Text>
          <Text style={styles.globalVerdict}>{data.verdict}</Text>
        </View>

        {data.criteria.map((crit) => (
          <View key={crit.criterion} style={styles.criterionBlock}>
            {/* Le titre ne doit pas rester seul en bas de page. */}
            <View wrap={false}>
              <View style={styles.criterionHeader}>
                <Text style={styles.criterionTitle}>
                  Critère {crit.criterion} — {crit.title}
                </Text>
                <Text
                  style={[
                    styles.criterionScore,
                    { color: STATUS_COLORS[crit.score === null ? 'non_applicable' : statusOf(crit.score)] },
                  ]}
                >
                  {crit.score === null ? '' : `${crit.score}%`}
                </Text>
              </View>
              <IndicatorLine ind={crit.indicators[0]} />
            </View>
            {crit.indicators.slice(1).map((ind) => (
              <IndicatorLine key={ind.id} ind={ind} />
            ))}
          </View>
        ))}

        {data.topActions.length > 0 && (
          <View style={styles.actionsBlock} break>
            <Text style={styles.sectionTitle}>Plan d'action prioritaire</Text>
            {data.topActions.map((ind) => (
              <View key={ind.id} style={styles.action} wrap={false}>
                <Text style={styles.actionTitle}>
                  Ind. {ind.id} — {ind.title} (score actuel : {ind.score}%)
                </Text>
                {ind.actions.map((a, i) => (
                  <Text key={i} style={styles.actionBullet}>• {a}</Text>
                ))}
              </View>
            ))}
          </View>
        )}

        <Text style={styles.disclaimer}>
          Rapport généré le {new Date(data.generatedAt).toLocaleDateString('fr-FR')} à partir d'un instantané
          des données CRM et des évaluations saisies par l'organisme. Ce document est un outil de préparation ; l'audit officiel Qualiopi reste conduit par
          un organisme certificateur accrédité COFRAC selon le Référentiel National Qualité.
        </Text>

        <PDFFooter organization={data.organization} docType="audit" legalMentions={data.legalMentions ?? null} />
      </Page>
    </Document>
  )
}
