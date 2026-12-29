import { useState } from 'react'
import { Award, FileDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useSealDocument } from '@/features/audit/hooks/use-document-seal'
import { useAuthContext } from '@/features/auth/auth-context'
import { useEnrollments } from '@/features/enrollments/hooks/use-enrollments'
import { CERTIFICATE_TYPES } from '@/lib/constants'
import { formatDay } from '@/lib/dates'
import { downloadBlob } from '@/lib/download'
import { CertificateForm } from '../components/CertificateForm'
import { useCertificates, type CertificateWithRelations } from '../hooks/use-certificates'

type CertificateType = keyof typeof CERTIFICATE_TYPES
const TYPES = Object.keys(CERTIFICATE_TYPES) as CertificateType[]

const typeOf = (certificate: { certificate_type: string }): CertificateType =>
  certificate.certificate_type === 'attestation' ? 'attestation' : 'realisation'

export function CertificatesPage() {
  const { profile, organization } = useAuthContext()
  const { data: certificates, isError } = useCertificates()
  const { data: enrollments, isError: enrollmentsFailed } = useEnrollments()
  const sealDocument = useSealDocument()
  const [creating, setCreating] = useState<{ id: string; type: CertificateType } | null>(null)
  const [editing, setEditing] = useState<string | null>(null)

  const toIssue = (enrollments ?? []).flatMap((enrollment) => {
    if (enrollment.status !== 'termine' || !certificates) return []
    const issued = certificates.filter((c) => c.enrollment_id === enrollment.id).map(typeOf)
    const missing = TYPES.filter((type) => !issued.includes(type))
    return missing.length ? [{ enrollment, missing }] : []
  })

  async function handleDownload(certificate: CertificateWithRelations) {
    if (!organization) return
    try {
      const { certificateBlob, certificateFilename } = await import('../lib/certificate-pdf')
      const blob = await certificateBlob(certificate, organization)
      downloadBlob(blob, certificateFilename(certificate))
      sealDocument.mutate({
        organizationId: organization.id,
        documentType: 'certificate',
        documentId: certificate.id,
        blob,
        sealedBy: profile?.id ?? null,
      })
    } catch {
      toast.error('Le PDF n’a pas pu être créé')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Certificats et attestations' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Certificats et attestations</h1>
        <p className="text-muted-foreground">
          Le certificat de réalisation justifie les heures auprès du financeur. L’attestation remet au stagiaire le
          résultat de ses acquis (Ind. 11).
        </p>
      </div>

      {isError || enrollmentsFailed ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les certificats.</p>
      ) : !certificates || !enrollments ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {toIssue.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">À délivrer</CardTitle>
                <p className="text-sm text-muted-foreground">Inscriptions terminées dont un document manque</p>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {toIssue.map(({ enrollment, missing }) => (
                    <li key={enrollment.id} className="space-y-3 py-3 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Who learner={enrollment.beneficiaries} formation={enrollment.sessions?.formations?.title} />
                        <div className="flex flex-wrap gap-2">
                          {missing.map((type) => (
                            <Button key={type} size="sm" variant="outline" onClick={() => setCreating({ id: enrollment.id, type })}>
                              {type === 'attestation' ? 'Attestation' : 'Certificat'}
                            </Button>
                          ))}
                        </div>
                      </div>
                      {creating?.id === enrollment.id && (
                        <CertificateForm
                          key={creating.type}
                          enrollment={enrollment}
                          type={creating.type}
                          onDone={() => setCreating(null)}
                        />
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {certificates.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <Award className="mb-4 h-12 w-12 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Aucun document délivré</h2>
              <p className="mt-1 text-sm text-muted-foreground">Ils se préparent quand une inscription est terminée</p>
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Délivrés</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {certificates.map((certificate) => {
                    const type = typeOf(certificate)
                    return (
                      <li key={certificate.id} className="space-y-3 py-3 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <Who
                              learner={certificate.enrollments.beneficiaries}
                              formation={certificate.enrollments.sessions?.formations?.title}
                            />
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span>{CERTIFICATE_TYPES[type]} du {formatDay(certificate.issued_date)}</span>
                              {certificate.sent_to_beneficiary && <Badge variant="success">Stagiaire</Badge>}
                              {certificate.sent_to_funder && <Badge variant="success">Financeur</Badge>}
                              {!certificate.sent_to_beneficiary && !certificate.sent_to_funder && (
                                <Badge variant="outline">Non transmis</Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={() => setEditing(certificate.id)}>Modifier</Button>
                            <Button size="sm" variant="outline" onClick={() => handleDownload(certificate)}>
                              <FileDown className="mr-2 h-4 w-4" />
                              PDF
                            </Button>
                          </div>
                        </div>
                        {editing === certificate.id && (
                          <CertificateForm
                            enrollment={{
                              id: certificate.enrollment_id,
                              session_id: certificate.enrollments.session_id,
                              beneficiary_id: certificate.enrollments.beneficiary_id,
                            }}
                            type={type}
                            certificate={certificate}
                            onDone={() => setEditing(null)}
                          />
                        )}
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}

function Who({ learner, formation }: { learner: { first_name: string; last_name: string } | null; formation?: string }) {
  return (
    <div className="min-w-0 text-sm">
      <p className="font-medium">{learner ? `${learner.first_name} ${learner.last_name}` : 'Stagiaire'}</p>
      <p>{formation ?? 'Formation'}</p>
    </div>
  )
}
