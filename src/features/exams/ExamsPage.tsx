import { Link } from 'react-router-dom'
import { ClipboardCheck, Loader2 } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDay, toIsoDay } from '@/lib/dates'
import { ExamBadge } from './ExamsCard'
import { examStep } from './exams'
import { useExamBoard } from './use-exams'

export function ExamsPage() {
  const { data, isLoading, isError } = useExamBoard()
  const today = toIsoDay(new Date())
  const exams = data?.exams ?? []
  const open = exams.filter((e) => examStep(e, today) !== 'termine')
  const done = exams.filter((e) => examStep(e, today) === 'termine').reverse()
  const unplanned = data?.unplanned ?? []

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Examens' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Examens</h1>
        <p className="text-muted-foreground">Inscriptions, dates et résultats des candidats aux certifications</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="text-sm text-destructive">Impossible de charger les examens.</p>
      ) : exams.length + unplanned.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center">
          <ClipboardCheck className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Aucun examen</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Les candidats apparaissent ici dès qu’ils sont inscrits à une formation liée à une certification.
          </p>
        </div>
      ) : (
        <>
          {unplanned.length > 0 && (
            <Section title="Candidats sans examen prévu">
              {unplanned.map((e) => (
                <Row
                  key={e.id}
                  id={e.id}
                  person={e.beneficiaries}
                  detail={`${e.sessions.formations.title}, fin de session le ${formatDay(e.sessions.end_date)}`}
                />
              ))}
            </Section>
          )}
          {[
            { title: 'À venir et résultats attendus', list: open },
            { title: 'Terminés', list: done },
          ].map(
            ({ title, list }) =>
              list.length > 0 && (
                <Section key={title} title={title}>
                  {list.map((exam) => (
                    <Row
                      key={exam.id}
                      id={exam.enrollment_id}
                      person={exam.enrollments.beneficiaries}
                      detail={`${exam.title} le ${formatDay(exam.exam_date)}${
                        !exam.registered_on && !exam.result && exam.registration_deadline
                          ? `, inscription avant le ${formatDay(exam.registration_deadline)}`
                          : ''
                      }`}
                    >
                      <ExamBadge exam={exam} today={today} />
                    </Row>
                  ))}
                </Section>
              ),
          )}
        </>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-0 pb-3">
        <ul className="divide-y">{children}</ul>
      </CardContent>
    </Card>
  )
}

interface RowProps {
  id: string
  person: { first_name: string; last_name: string } | null
  detail: string
  children?: React.ReactNode
}

function Row({ id, person, detail, children }: RowProps) {
  return (
    <li>
      <Link
        to={`/dashboard/inscriptions/${id}`}
        className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 text-sm hover:bg-accent/40"
      >
        <span className="min-w-0">
          <span className="block font-medium">{person?.first_name} {person?.last_name}</span>
          <span className="text-muted-foreground">{detail}</span>
        </span>
        {children}
      </Link>
    </li>
  )
}
