import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'
import type { BpfAggregates } from '../hooks/use-bpf-declarations'

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 90, fontSize: 9.5, fontFamily: 'Helvetica' },
  subtitle: { fontSize: 11, textAlign: 'center', marginBottom: 6, color: '#555' },
  intro: { fontSize: 9, textAlign: 'center', marginBottom: 20, color: '#777' },
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
    borderBottomStyle: 'solid',
  },
  sectionSub: { fontSize: 9, color: '#666', marginBottom: 6 },
  row: { flexDirection: 'row', marginBottom: 3 },
  label: { flex: 2 },
  value: { flex: 1, textAlign: 'right' },
  bold: { fontWeight: 'bold' },
  table: { marginTop: 4 },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f3f3f3',
    paddingVertical: 4,
    paddingHorizontal: 6,
    marginBottom: 2,
  },
  tableHeaderCell: { flex: 1, fontSize: 9, fontWeight: 'bold' },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: '#eee',
    borderBottomStyle: 'solid',
  },
  tableCell: { flex: 1, fontSize: 9 },
  tableCellRight: { flex: 1, fontSize: 9, textAlign: 'right' },
  totalRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 6,
    backgroundColor: '#fafafa',
    marginTop: 2,
  },
  disclaimer: { fontSize: 8, color: '#888', marginTop: 20, fontStyle: 'italic', lineHeight: 1.4 },
})

const CATEGORY_LABELS: Record<string, string> = {
  af: 'A — Actions de formation',
  bc: 'B — Bilans de compétences',
  vae: 'C — Actions de VAE',
  cfa: 'D — Apprentissage',
}

export interface BPFPDFData {
  organization: PDFOrgInfo
  year: number
  aggregates: BpfAggregates
  reference?: string
  legalMentions?: string | null
}

export function BPFCerfaPDF({ data }: { data: BPFPDFData }) {
  const fmt = (n: number) =>
    new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)
  const fmtEuros = (n: number) =>
    new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2 }).format(n)

  const a = data.aggregates

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader
          organization={data.organization}
          documentTitle={`BILAN PÉDAGOGIQUE ET FINANCIER ${data.year}`}
          documentRef={data.reference ?? `BPF-${data.year}`}
        />

        <Text style={styles.subtitle}>Cerfa 10443 — article L.6352-11 du Code du travail</Text>
        <Text style={styles.intro}>
          Déclaration annuelle à transmettre à la DGEFP via bilanpedagogique.travail.gouv.fr
        </Text>

        {/* Section A : identification */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>A — Identification de l'organisme</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Raison sociale</Text>
            <Text style={[styles.value, styles.bold]}>{data.organization.name}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>SIRET</Text>
            <Text style={styles.value}>{data.organization.siret ?? '—'}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>N° de déclaration d'activité (NDA)</Text>
            <Text style={styles.value}>{data.organization.nda ?? '—'}</Text>
          </View>
        </View>

        {/* Section F (3-4) : volume d'activité */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>F — Bilan pédagogique</Text>
          <Text style={styles.sectionSub}>Volume d'activité au titre de l'année {data.year}</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Nombre de stagiaires / apprentis (total, personnes distinctes)</Text>
            <Text style={[styles.value, styles.bold]}>{a.stagiaires_total}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Dont apprentis</Text>
            <Text style={styles.value}>{a.apprentis_count}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Dont personnes en situation de handicap</Text>
            <Text style={styles.value}>{a.psh_count}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre de sessions de formation</Text>
            <Text style={styles.value}>{a.sessions_count}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Nombre total d'heures-stagiaires</Text>
            <Text style={[styles.value, styles.bold]}>{fmt(a.heures_stagiaires_total)} h</Text>
          </View>
        </View>

        {/* Ventilation par type d'action */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>F — Ventilation par type d'action</Text>
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={styles.tableHeaderCell}>Type d'action</Text>
              <Text style={[styles.tableHeaderCell, { textAlign: 'right' }]}>Stagiaires</Text>
              <Text style={[styles.tableHeaderCell, { textAlign: 'right' }]}>Heures-stagiaires</Text>
            </View>
            {a.by_category.length === 0 ? (
              <View style={styles.tableRow}>
                <Text style={styles.tableCell}>(aucune session enregistrée sur {data.year})</Text>
                <Text style={styles.tableCellRight}>—</Text>
                <Text style={styles.tableCellRight}>—</Text>
              </View>
            ) : (
              a.by_category.map((row) => (
                <View key={row.category} style={styles.tableRow}>
                  <Text style={styles.tableCell}>{CATEGORY_LABELS[row.category] ?? row.category}</Text>
                  <Text style={styles.tableCellRight}>{row.stagiaires}</Text>
                  <Text style={styles.tableCellRight}>{fmt(row.heures_stagiaires)} h</Text>
                </View>
              ))
            )}
            <View style={styles.totalRow}>
              <Text style={[styles.tableCell, styles.bold]}>Total</Text>
              <Text style={[styles.tableCellRight, styles.bold]}>{a.stagiaires_total}</Text>
              <Text style={[styles.tableCellRight, styles.bold]}>{fmt(a.heures_stagiaires_total)} h</Text>
            </View>
          </View>
        </View>

        {/* Section F (financier) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>F — Bilan financier</Text>
          <Text style={styles.sectionSub}>
            Chiffre d'affaires formation professionnelle continue (factures émises durant l'année)
          </Text>

          <View style={styles.row}>
            <Text style={styles.label}>Nombre de factures émises</Text>
            <Text style={styles.value}>{a.revenue.count_issued}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total HT</Text>
            <Text style={[styles.value, styles.bold]}>{fmtEuros(Number(a.revenue.total_ht))}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total TTC</Text>
            <Text style={styles.value}>{fmtEuros(Number(a.revenue.total_ttc))}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Montant encaissé (règlements reçus)</Text>
            <Text style={styles.value}>{fmtEuros(Number(a.revenue.amount_paid))}</Text>
          </View>
        </View>

        <Text style={styles.disclaimer}>
          Ce document est un extrait automatisé des données de gestion de l'organisme (sessions, inscriptions, factures)
          au titre de l'exercice {data.year}. Il n'a pas valeur de déclaration officielle : la déclaration définitive
          doit être transmise à la DGEFP via bilanpedagogique.travail.gouv.fr avant le 31 mai {data.year + 1}.
          Toute divergence doit être corrigée en amont de la télédéclaration.
        </Text>

        <PDFFooter organization={data.organization} docType="bpf" legalMentions={data.legalMentions ?? null} />
      </Page>
    </Document>
  )
}
