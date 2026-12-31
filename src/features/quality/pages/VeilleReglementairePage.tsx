import { useState } from 'react'
import { Search, ExternalLink, Clock, Tag, BookOpen, Scale, Shield, Landmark } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { WatchJournal } from '../components/WatchJournal'
import { WatchSuggestions } from '../components/WatchSuggestions'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { daysBetween, formatDay, toIsoDay } from '@/lib/dates'
import { REGULATORY_ITEMS, REVIEWED_AT, REVIEW_EVERY_DAYS } from '../lib/regulatory-watch'

const CATEGORY_CONFIG = {
  reglementation: { icon: Scale, label: 'Réglementation', color: 'text-blue-600' },
  qualiopi: { icon: Shield, label: 'Qualiopi', color: 'text-purple-600' },
  financement: { icon: Landmark, label: 'Financement', color: 'text-green-600' },
  formation: { icon: BookOpen, label: 'Formation pro', color: 'text-orange-600' },
}

const IMPACT_CONFIG = {
  info: { label: 'Information', variant: 'secondary' as const },
  action: { label: 'Action requise', variant: 'warning' as const },
  critique: { label: 'Critique', variant: 'destructive' as const },
}

export function VeilleReglementairePage() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('')
  const [impactFilter, setImpactFilter] = useState<string>('')

  const filtered = REGULATORY_ITEMS.filter((item) => {
    const term = search.toLowerCase()
    const matchesSearch = !term ||
      item.title.toLowerCase().includes(term) ||
      item.summary.toLowerCase().includes(term) ||
      item.tags.some((t) => t.toLowerCase().includes(term))
    const matchesCategory = !categoryFilter || item.category === categoryFilter
    const matchesImpact = !impactFilter || item.impact === impactFilter
    return matchesSearch && matchesCategory && matchesImpact
  })

  const isOutdated = daysBetween(REVIEWED_AT, toIsoDay(new Date())) > REVIEW_EVERY_DAYS
  const criticalCount = REGULATORY_ITEMS.filter((i) => i.impact === 'critique').length
  const actionCount = REGULATORY_ITEMS.filter((i) => i.impact === 'action').length

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Veille réglementaire' }]} />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2">
          <BookOpen className="h-8 w-8" />
          Veille réglementaire
        </h1>
        <p className="text-muted-foreground">
          Suivi des évolutions réglementaires, Qualiopi et financements
        </p>
      </div>

      <WatchSuggestions />

      <WatchJournal />

      <div>
        <h2 className="text-xl font-semibold">Repères réglementaires</h2>
        <p className="text-sm text-muted-foreground">
          Relus par Tadribe le {formatDay(REVIEWED_AT)}. Ils ne remplacent pas votre propre veille.
          {isOutdated && ' Cette relecture a plus de trois mois : vérifiez chaque point à la source.'}
        </p>
      </div>

      {/* Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-red-200">
          <CardContent className="pt-6 flex items-center gap-4">
            <Badge variant="destructive" className="text-lg px-3 py-1">{criticalCount}</Badge>
            <div>
              <p className="text-sm font-semibold">Points critiques</p>
              <p className="text-xs text-muted-foreground">À surveiller en priorité</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-orange-200">
          <CardContent className="pt-6 flex items-center gap-4">
            <Badge variant="warning" className="text-lg px-3 py-1">{actionCount}</Badge>
            <div>
              <p className="text-sm font-semibold">Actions requises</p>
              <p className="text-xs text-muted-foreground">À traiter prochainement</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 flex items-center gap-4">
            <Badge variant="secondary" className="text-lg px-3 py-1">{REGULATORY_ITEMS.length}</Badge>
            <div>
              <p className="text-sm font-semibold">Total des éléments</p>
              <p className="text-xs text-muted-foreground">Base de veille</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher (titre, contenu, tag)..."
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="flex h-10 rounded-md border border-input bg-card px-3 py-2 text-sm"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Toutes catégories</option>
          {Object.entries(CATEGORY_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>
        <select
          className="flex h-10 rounded-md border border-input bg-card px-3 py-2 text-sm"
          value={impactFilter}
          onChange={(e) => setImpactFilter(e.target.value)}
        >
          <option value="">Tous impacts</option>
          {Object.entries(IMPACT_CONFIG).map(([key, config]) => (
            <option key={key} value={key}>{config.label}</option>
          ))}
        </select>
      </div>

      {/* Items list */}
      <div className="space-y-4">
        {filtered.map((item) => {
          const catConfig = CATEGORY_CONFIG[item.category]
          const impactConfig = IMPACT_CONFIG[item.impact]
          const CatIcon = catConfig.icon
          return (
            <Card key={item.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <CatIcon className={`h-5 w-5 mt-0.5 shrink-0 ${catConfig.color}`} />
                    <div>
                      <CardTitle className="text-base leading-tight">{item.title}</CardTitle>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        {item.date && (
                          <>
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>{formatDay(item.date)}</span>
                            <span>—</span>
                          </>
                        )}
                        <span>{item.source}</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant={impactConfig.variant}>{impactConfig.label}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{item.summary}</p>
                <div className="flex items-center gap-2 mt-3 flex-wrap">
                  <Tag className="h-3 w-3 text-muted-foreground" />
                  {item.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                  ))}
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    Voir la source <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </CardContent>
            </Card>
          )
        })}

        {filtered.length === 0 && (
          <div className="text-center py-12">
            <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">Aucun résultat</h3>
            <p className="text-sm text-muted-foreground mt-1">Modifiez vos critères de recherche</p>
          </div>
        )}
      </div>
    </div>
  )
}
