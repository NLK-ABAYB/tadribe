export interface Slot {
  slot_date: string
  start_time: string | null
  end_time: string | null
}

const MAX_DAYS = 12
const hour = (time: string | null) => (time ? time.slice(0, 5).replace(':', 'h') : '?')

/** « lundi 5 janvier 2026 : 09h00-12h30, 13h30-17h00 », une ligne par jour. */
export function scheduleLines(slots: Slot[]): string[] {
  const days = new Map<string, string[]>()
  for (const slot of slots) {
    const hours = days.get(slot.slot_date) ?? []
    if (slot.start_time || slot.end_time) hours.push(`${hour(slot.start_time)}-${hour(slot.end_time)}`)
    days.set(slot.slot_date, hours)
  }
  const lines = [...days].map(([date, hours]) => {
    const label = new Date(date).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    return hours.length ? `${label} : ${hours.join(', ')}` : label
  })
  const more = lines.length - MAX_DAYS
  return more > 0 ? [...lines.slice(0, MAX_DAYS), `et ${more} autre${more > 1 ? 's' : ''} jour${more > 1 ? 's' : ''}`] : lines
}
