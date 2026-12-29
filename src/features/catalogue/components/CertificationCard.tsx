import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useAuthContext } from '@/features/auth/auth-context'
import type { Tables, TablesUpdate } from '@/types/supabase'
import { useCertifications } from '../hooks/use-certifications'
import { useUpdateFormation } from '../hooks/use-formations'
import { coverage, readBlocks, readMapping, skillKey, type SkillMapping } from '../lib/certification'
import { readProgram } from '../lib/program'

/** Which module of the programme teaches each skill of the certification (ind. 7). */
export function CertificationCard({ formation }: { formation: Tables<'formations'> }) {
  const { role } = useAuthContext()
  const { data: certifications } = useCertifications()
  const updateFormation = useUpdateFormation()
  const [draft, setDraft] = useState<SkillMapping | null>(null)

  const certification = certifications?.find((c) => c.id === formation.certification_id)
  const modules = readProgram(formation.program_content)
  const blocks = readBlocks(certification?.blocks ?? null)
  const saved = readMapping(formation.certification_mapping)
  const mapping = draft ?? saved
  const { total, covered } = coverage(blocks, mapping, modules)

  if (!certifications || (!role.isStaff && !certification)) return null

  async function save(updates: TablesUpdate<'formations'>) {
    try {
      await updateFormation.mutateAsync({ id: formation.id, ...updates })
      toast.success('Formation mise à jour')
      setDraft(null)
    } catch {
      toast.error('La modification n’a pas été enregistrée')
    }
  }

  function toggle(key: string, title: string) {
    const titles = mapping[key] ?? []
    setDraft({ ...mapping, [key]: titles.includes(title) ? titles.filter((t) => t !== title) : [...titles, title] })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Certification préparée (Ind. 7)</CardTitle>
        {total > 0 && (
          <p className="text-sm text-muted-foreground">
            {covered} compétence{covered > 1 ? 's' : ''} sur {total} enseignée{covered > 1 ? 's' : ''} par le programme
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {role.isStaff ? (
          <div className="max-w-xl space-y-2">
            <Label htmlFor="formation-certification">Certification</Label>
            <Select
              id="formation-certification"
              value={formation.certification_id ?? ''}
              disabled={updateFormation.isPending}
              onChange={(e) => save({ certification_id: e.target.value || null })}
            >
              <option value="">Aucune : formation non certifiante</option>
              {certifications.map((c) => <option key={c.id} value={c.id}>{c.code} : {c.title}</option>)}
            </Select>
            {certifications.length === 0 && (
              <p className="text-muted-foreground">
                <Link to="/dashboard/certifications" className="text-primary hover:underline">Ajoutez d’abord la certification</Link>{' '}
                à votre liste.
              </p>
            )}
          </div>
        ) : (
          <p>{certification?.code} : {certification?.title}</p>
        )}

        {certification && total === 0 && (
          <p className="text-muted-foreground">
            Le référentiel de cette certification est vide.{' '}
            <Link to="/dashboard/certifications" className="text-primary hover:underline">Saisir ses compétences</Link>
          </p>
        )}
        {total > 0 && modules.length === 0 && (
          <p className="text-muted-foreground">Rédigez le programme détaillé pour relier ses modules aux compétences.</p>
        )}
        {total > 0 && modules.length > 0 && blocks.map((block) => (
          <section key={block.title} className="space-y-2">
            <h3 className="font-medium">{block.title}</h3>
            <ul className="divide-y rounded-lg border">
              {block.skills.map((skill) => {
                const key = skillKey(block, skill)
                const taught = modules.some((m) => mapping[key]?.includes(m.title))
                return (
                  <li key={key}>
                    <fieldset className="space-y-2 p-3">
                      <legend className="float-left mb-2 w-full">
                        {skill}
                        {!taught && <span className="text-destructive"> (non couverte)</span>}
                      </legend>
                      <div className="clear-both flex flex-wrap gap-2">
                        {modules.map((module, index) => (
                          <label
                            key={index}
                            className="cursor-pointer rounded-full border px-3 py-1.5 has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-primary-foreground has-[:disabled]:cursor-default has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                          >
                            <input
                              type="checkbox"
                              className="sr-only"
                              disabled={!role.isStaff}
                              checked={mapping[key]?.includes(module.title) ?? false}
                              onChange={() => toggle(key, module.title)}
                            />
                            {module.title}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
        {draft && (
          <div className="flex gap-2">
            <Button disabled={updateFormation.isPending} onClick={() => save({ certification_mapping: draft })}>
              Enregistrer la correspondance
            </Button>
            <Button variant="outline" onClick={() => setDraft(null)}>Annuler</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
