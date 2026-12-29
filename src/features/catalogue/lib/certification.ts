import type { Json } from '@/types/supabase'
import type { ProgramModule } from './program'

export interface SkillBlock {
  title: string
  skills: string[]
}

/** Titles of the modules that teach each skill, by skillKey(). */
export type SkillMapping = Record<string, string[]>

const isObject = (value: Json | undefined): value is { [key: string]: Json | undefined } =>
  !!value && typeof value === 'object' && !Array.isArray(value)

const strings = (value: Json | undefined): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []

export function readBlocks(raw: Json | null): SkillBlock[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((block) =>
    isObject(block) && typeof block.title === 'string' ? { title: block.title, skills: strings(block.skills) } : [],
  )
}

export function readMapping(raw: Json | null): SkillMapping {
  return isObject(raw ?? undefined)
    ? Object.fromEntries(Object.entries(raw as object).map(([key, value]) => [key, strings(value as Json)]))
    : {}
}

export const skillKey = (block: SkillBlock, skill: string) => `${block.title} | ${skill}`

/** A module that was renamed or removed no longer counts. */
export function coverage(blocks: SkillBlock[], mapping: SkillMapping, modules: ProgramModule[]) {
  const titles = new Set(modules.map((m) => m.title))
  const keys = blocks.flatMap((block) => block.skills.map((skill) => skillKey(block, skill)))
  const covered = keys.filter((key) => mapping[key]?.some((title) => titles.has(title))).length
  return { total: keys.length, covered, complete: keys.length > 0 && covered === keys.length }
}

/** "RNCP 37 123", "rncp37123" and "37123" all become RNCP37123. Null when there is no number. */
export function normalizeCode(registry: string, code: string): string | null {
  const digits = code.replace(/\D/g, '')
  return digits ? `${registry.toUpperCase()}${digits}` : null
}

export function franceCompetencesUrl(registry: string, code: string): string {
  return `https://www.francecompetences.fr/recherche/${registry}/${code.replace(/\D/g, '')}/`
}
