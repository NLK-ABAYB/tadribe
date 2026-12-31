import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { PDFFooter } from '@/features/shared/pdf/PDFFooter'
import { PDFHeader, type PDFOrgInfo } from '@/features/shared/pdf/PDFHeader'
import { byMonth, monthLabel, sessionWeeks, WEEK_KINDS, weekLabel, type AlternanceCalendar, type WeekKind } from './calendar'

const COLORS: Record<WeekKind, { backgroundColor: string; color: string }> = {
  centre: { backgroundColor: '#1F4D3A', color: '#FFFFFF' },
  entreprise: { backgroundColor: '#F6C89F', color: '#3B2412' },
  mixte: { backgroundColor: '#DCE8E1', color: '#1F4D3A' },
  conges: { backgroundColor: '#EEEEEE', color: '#555555' },
}

const styles = StyleSheet.create({
  page: { padding: 40, paddingBottom: 90, fontSize: 9, fontFamily: 'Helvetica' },
  intro: { fontSize: 10, marginBottom: 10, lineHeight: 1.4 },
  month: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  monthName: { width: 85, fontWeight: 'bold' },
  week: { width: 80, marginRight: 4, padding: 4, borderRadius: 2, textAlign: 'center' },
})

export function CalendarPDF({ organization, formation, start, end, calendar }: {
  organization: PDFOrgInfo
  formation: string
  start: string
  end: string
  calendar: AlternanceCalendar
}) {
  const day = (iso: string) => new Date(iso).toLocaleDateString('fr-FR')
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PDFHeader organization={organization} documentTitle="CALENDRIER DE L’ALTERNANCE" />
        <Text style={styles.intro}>{formation}, du {day(start)} au {day(end)}</Text>
        {calendar.note ? <Text style={styles.intro}>{calendar.note}</Text> : null}
        {byMonth(sessionWeeks(start, end)).map(({ month, weeks }) => (
          <View key={month} style={styles.month} wrap={false}>
            <Text style={styles.monthName}>{monthLabel(month)}</Text>
            {weeks.map((week) => {
              const kind = calendar.weeks[week]
              return (
                <View key={week} style={[styles.week, kind ? COLORS[kind] : COLORS.conges]}>
                  <Text>{weekLabel(week)}</Text>
                  <Text>{kind ? WEEK_KINDS[kind] : 'À définir'}</Text>
                </View>
              )
            })}
          </View>
        ))}
        <PDFFooter organization={organization} docType="calendrier" />
      </Page>
    </Document>
  )
}
