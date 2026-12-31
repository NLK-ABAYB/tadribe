// Shared with the application, which re-exports it from src/features/enrollments/lib/withdrawal.ts.

const addDays = (iso: string, days: number) => new Date(Date.parse(iso) + days * 86_400_000).toISOString().slice(0, 10)

/** Dimanche de Pâques (calcul de Meeus). */
function easter(year: number): string {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return `${year}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`
}

const FIXED_HOLIDAYS = ['01-01', '05-01', '05-08', '07-14', '08-15', '11-01', '11-11', '12-25']

function isWorkingDay(iso: string): boolean {
  const weekday = new Date(iso).getUTCDay()
  if (weekday === 0 || weekday === 6 || FIXED_HOLIDAYS.includes(iso.slice(5))) return false
  const sunday = easter(Number(iso.slice(0, 4)))
  return ![1, 39, 50].some((days) => addDays(sunday, days) === iso)
}

/**
 * Dernier jour pour se rétracter : 10 jours après la signature (code du travail, L.6353-5), 14 si le contrat
 * est signé à distance ou hors des locaux (code de la consommation, L.221-18). Un délai qui finit un samedi,
 * un dimanche ou un jour férié va jusqu'au jour ouvrable suivant (L.221-19), appliqué aux deux cas.
 */
export function withdrawalDeadline(signedOn: string, remote: boolean): string {
  let day = addDays(signedOn, remote ? 14 : 10)
  while (!isWorkingDay(day)) day = addDays(day, 1)
  return day
}
