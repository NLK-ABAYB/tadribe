export function holdsSeat(enrollment: { status: string | null }): boolean {
  return enrollment.status !== 'annule' && enrollment.status !== 'abandonne'
}
