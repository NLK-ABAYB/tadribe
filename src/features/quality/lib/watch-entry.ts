import type { WatchEntryFormData } from '../components/WatchEntryForm'

const INDICATORS = { legale: [23], metiers: [24], pedagogique: [25], technologique: [25] }

export function toWatchEntry(data: WatchEntryFormData) {
  return {
    title: data.title,
    category: data.category,
    recorded_at: data.recorded_at,
    source: data.source || null,
    source_url: data.source_url || null,
    content: data.content || null,
    action_taken: data.action_taken || null,
    qualiopi_indicators: INDICATORS[data.category],
  }
}
