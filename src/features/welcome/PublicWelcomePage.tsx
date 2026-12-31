import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { CheckCircle2, Download, ExternalLink, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LegalLinks } from '@/features/legal/LegalLinks'
import { formatDay } from '@/lib/dates'
import { addressLine, saveBlob } from './address'
import { scheduleLines } from './schedule'
import { useAcceptRules, usePublicWelcome, welcomeDocumentUrl, type PublicWelcome } from './use-welcome'

export function PublicWelcomePage() {
  const { token = '' } = useParams<{ token: string }>()
  const { data: welcome, isLoading } = usePublicWelcome(token)

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-xl space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : !welcome ? (
          <Card>
            <CardContent className="py-10 text-center">
              <h1 className="text-xl font-semibold">Dossier indisponible</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Le lien est incomplet, ou l’inscription n’est plus en cours. Contactez votre organisme de formation.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <header className="space-y-2">
              <p className="text-sm text-muted-foreground">{welcome.organization.name}</p>
              <h1 className="text-3xl font-semibold tracking-tight">Bienvenue {welcome.beneficiary.first_name}</h1>
              <p className="text-muted-foreground">{welcome.formation.title}</p>
            </header>
            <DetailsCard welcome={welcome} />
            <DocumentsCard welcome={welcome} token={token} />
            <ContactCard welcome={welcome} />
          </>
        )}
        <LegalLinks />
      </div>
    </main>
  )
}

function DetailsCard({ welcome }: { welcome: PublicWelcome }) {
  const { session, location, trainer, slots } = welcome
  const [building, setBuilding] = useState(false)

  async function downloadConvocation() {
    setBuilding(true)
    try {
      const { convocationBlob } = await import('./convocation-pdf')
      saveBlob(await convocationBlob(welcome), 'convocation.pdf')
    } catch {
      toast.error('La convocation n’a pas pu être créée')
    } finally {
      setBuilding(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Votre convocation</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <dl className="space-y-3">
          <Detail label="Dates">
            {session.start_date === session.end_date
              ? formatDay(session.start_date)
              : `Du ${formatDay(session.start_date)} au ${formatDay(session.end_date)}`}
          </Detail>
          {slots.length > 0 && (
            <Detail label="Horaires">
              <ul>
                {scheduleLines(slots).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </Detail>
          )}
          <Detail label="Lieu">
            {!session.is_remote ? (
              (addressLine(location) ?? 'Communiqué prochainement')
            ) : session.remote_url && /^https?:\/\//.test(session.remote_url) ? (
              <a href={session.remote_url} className="break-all text-primary underline">
                {session.remote_url}
              </a>
            ) : (
              'À distance, lien de connexion envoyé séparément'
            )}
          </Detail>
          {trainer && (
            <Detail label="Avec">
              {trainer.first_name} {trainer.last_name}
            </Detail>
          )}
          {welcome.formation.prerequisites && <Detail label="Prérequis">{welcome.formation.prerequisites}</Detail>}
        </dl>
        <Button variant="outline" onClick={downloadConvocation} disabled={building}>
          {building ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Télécharger la convocation
        </Button>
      </CardContent>
    </Card>
  )
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

function DocumentsCard({ welcome, token }: { welcome: PublicWelcome; token: string }) {
  if (!welcome.has_booklet && !welcome.has_rules) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">À lire avant de commencer</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap gap-2">
          {welcome.has_booklet && <DocumentLink href={welcomeDocumentUrl(token, 'booklet')}>Livret d’accueil</DocumentLink>}
          {welcome.has_rules && <DocumentLink href={welcomeDocumentUrl(token, 'rules')}>Règlement intérieur</DocumentLink>}
        </div>
        {welcome.rules_accepted_at ? (
          <p className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" />
            Règlement intérieur accepté le {formatDay(welcome.rules_accepted_at)}
          </p>
        ) : (
          welcome.has_rules && <RulesForm token={token} />
        )}
      </CardContent>
    </Card>
  )
}

function DocumentLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Button variant="outline" asChild>
      <a href={href} target="_blank" rel="noreferrer">
        <ExternalLink className="mr-2 h-4 w-4" />
        {children}
      </a>
    </Button>
  )
}

function RulesForm({ token }: { token: string }) {
  const accept = useAcceptRules(token)
  const [name, setName] = useState('')
  const [agreed, setAgreed] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    try {
      await accept.mutateAsync(name)
      toast.success('Merci, votre accord est enregistré')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Votre accord n’a pas été enregistré')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-lg bg-secondary/50 p-4">
      <div className="space-y-2">
        <Label htmlFor="rules-name">Vos prénom et nom</Label>
        <Input
          id="rules-name"
          autoComplete="name"
          minLength={2}
          maxLength={120}
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          required
          className="mt-0.5 h-4 w-4 accent-primary"
          checked={agreed}
          onChange={(event) => setAgreed(event.target.checked)}
        />
        J’ai lu le règlement intérieur et je l’accepte.
      </label>
      <Button type="submit" disabled={!agreed || name.trim().length < 2 || accept.isPending}>
        {accept.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Accepter le règlement
      </Button>
    </form>
  )
}

function ContactCard({ welcome: { organization, disability_contact: contact } }: { welcome: PublicWelcome }) {
  const reach = (person: { email: string | null; phone: string | null }) =>
    [person.email, person.phone].filter(Boolean).join(' ou ')
  if (!reach(organization) && !contact) return null
  return (
    <Card>
      <CardContent className="space-y-3 pt-6 text-sm">
        {reach(organization) && (
          <p>
            Une question, un empêchement ? {organization.name} : {reach(organization)}
          </p>
        )}
        {contact && (
          <p>
            Besoin d’un aménagement lié à un handicap ? {contact.name}
            {reach(contact) && ` : ${reach(contact)}`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
