import { cn } from '@/lib/utils'

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={cn('h-9 w-9 shrink-0', className)}>
      <rect width="40" height="40" rx="12" className="fill-primary" />
      <path d="M11 20.5h18M20 20.5V31" fill="none" className="stroke-primary-foreground" strokeWidth="5" strokeLinecap="round" />
      <circle cx="20" cy="11.5" r="3.6" className="fill-apricot" />
    </svg>
  )
}
