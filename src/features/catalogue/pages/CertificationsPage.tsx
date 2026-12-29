import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuthContext } from '@/features/auth/auth-context'
import { formatDay, toIsoDay } from '@/lib/dates'
import { CertificationForm, type CertificationValues } from '../components/CertificationForm'
import { useCertifications, useSaveCertification } from '../hooks/use-certifications'
import { franceCompetencesUrl, readBlocks } from '../lib/certification'

export function CertificationsPage() {
  const { profile } = useAuthContext()
  const { data: certifications, isLoading, isError } = useCertifications()
  const saveCertification = useSaveCertification()
  const [editing, setEditing] = useState<string | null>(null)
  const today = toIsoDay(new Date())

  async function handleSave(values: CertificationValues, id?: string) {
    if (!profile?.organization_id) return
    try {
      await saveCertification.mutateAsync({ ...values, id, organization_id: profile.organization_id })
      toast.success('Certification enregistrée')
      setEditing(null)
    } catch (error) {
      const duplicate = (error as { code?: string }).code === '23505'
      toast.error(duplicate ? 'Cette certification est déjà dans votre liste' : 'La certification n’a pas été enregistrée')
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Certifications' }]} />
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Certifications</h1>
          <p className="text-muted-foreground">Les certifications RNCP et RS que préparent vos formations (Ind. 7)</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="mr-2 h-4 w-4" />
          Ajouter une certification
        </Button>
      </div>

      {editing === 'new' && (
        <Card>
          <CardContent className="pt-6">
            <CertificationForm onSubmit={(v) => handleSave(v)} onCancel={() => setEditing(null)} isSubmitting={saveCertification.isPending} />
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : isError ? (
        <p className="py-12 text-center text-destructive">Impossible de charger les certifications.</p>
      ) : !certifications?.length ? (
        editing !== 'new' && (
          <p className="py-12 text-center text-muted-foreground">
            Aucune certification. Ajoutez-en une, puis associez-la à une formation depuis sa fiche.
          </p>
        )
      ) : (
        <ul className="space-y-4">
          {certifications.map((certification) => {
            const blocks = readBlocks(certification.blocks)
            const skills = blocks.reduce((sum, b) => sum + b.skills.length, 0)
            const expired = !!certification.valid_until && certification.valid_until < today
            return (
              <li key={certification.id}>
                <Card>
                  <CardContent className="space-y-3 pt-6 text-sm">
                    {editing === certification.id ? (
                      <CertificationForm
                        certification={certification}
                        onSubmit={(v) => handleSave(v, certification.id)}
                        onCancel={() => setEditing(null)}
                        isSubmitting={saveCertification.isPending}
                      />
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-base font-medium">{certification.title}</p>
                            <p className="text-muted-foreground">
                              {[
                                certification.code,
                                certification.level && `niveau ${certification.level}`,
                                certification.certifier,
                              ].filter(Boolean).join(', ')}
                            </p>
                          </div>
                          {certification.valid_until && (
                            <Badge variant={expired ? 'destructive' : 'outline'}>
                              {expired ? 'Expirée depuis le' : 'Valable jusqu’au'} {formatDay(certification.valid_until)}
                            </Badge>
                          )}
                        </div>
                        <p className="text-muted-foreground">
                          {skills
                            ? `${blocks.length} bloc${blocks.length > 1 ? 's' : ''}, ${skills} compétence${skills > 1 ? 's' : ''}`
                            : 'Référentiel à saisir : ajoutez les blocs et leurs compétences.'}
                        </p>
                        {certification.formations.length > 0 && (
                          <p>
                            Préparée par{' '}
                            {certification.formations.map((formation, index) => (
                              <span key={formation.id}>
                                {index > 0 && ', '}
                                <Link to={`/dashboard/formations/${formation.id}`} className="text-primary hover:underline">
                                  {formation.title}
                                </Link>
                              </span>
                            ))}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-4">
                          {certification.organization_id && (
                            <Button size="sm" variant="outline" onClick={() => setEditing(certification.id)}>Modifier</Button>
                          )}
                          <a
                            href={franceCompetencesUrl(certification.registry, certification.code)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            Fiche France compétences
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
