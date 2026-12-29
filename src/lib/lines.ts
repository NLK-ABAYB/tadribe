import type { Json } from '@/types/supabase'

/** One item per non-empty line of a text area. */
export function toLines(text: string): string[] {
  return text.split('\n').map((line) => line.trim()).filter(Boolean)
}

export function readLines(json: Json | null): string[] {
  return Array.isArray(json) ? json.filter((item) => typeof item === 'string') : []
}
