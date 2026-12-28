interface SchedulableSession {
  start_date: string
  end_date: string
  status: string | null
}

function localIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Sessions running now or still to come, soonest first. */
export function selectUpcomingSessions<T extends SchedulableSession>(sessions: T[], now = new Date(), limit = 5): T[] {
  const today = localIsoDate(now)
  return sessions
    .filter((s) => s.end_date >= today && s.status !== 'annulee' && s.status !== 'terminee')
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
    .slice(0, limit)
}
