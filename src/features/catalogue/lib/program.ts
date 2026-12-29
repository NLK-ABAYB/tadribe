import type { Json } from '@/types/supabase'

export interface ProgramModule {
  title: string
  duration_hours: number | null
  content: string
}

/** `formations.program_content` is free JSON: anything that isn't a titled module is ignored. */
export function readProgram(raw: Json | null | undefined): ProgramModule[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return []
    if (typeof item.title !== 'string' || !item.title.trim()) return []
    return {
      title: item.title,
      duration_hours: typeof item.duration_hours === 'number' ? item.duration_hours : null,
      content: typeof item.content === 'string' ? item.content : '',
    }
  })
}

export function programHours(modules: ProgramModule[]): number {
  return modules.reduce((sum, module) => sum + (module.duration_hours ?? 0), 0)
}

export function formatHours(hours: number): string {
  return `${hours.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} h`
}
