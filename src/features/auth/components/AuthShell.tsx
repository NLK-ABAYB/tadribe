import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BrandMark } from '@/components/brand/BrandMark'
import { PeopleGroup } from '@/components/brand/People'
import { LegalLinks } from '@/features/legal/LegalLinks'

interface AuthShellProps {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Link to="/" className="flex w-fit items-center gap-2.5 font-display text-xl font-semibold">
          <BrandMark />
          Tadribe
        </Link>
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted-foreground">{description}</p>
          <div className="mt-8">{children}</div>
          {footer && <p className="mt-8 text-sm text-muted-foreground">{footer}</p>}
        </main>
        <LegalLinks />
      </div>
      <aside className="hidden flex-col justify-between overflow-hidden bg-primary text-primary-foreground lg:flex">
        <p className="max-w-md p-14 font-display text-4xl font-semibold leading-tight tracking-tight">
          Vous formez. Tadribe tient les papiers en ordre.
        </p>
        <PeopleGroup className="mx-auto w-full max-w-2xl px-8" />
      </aside>
    </div>
  )
}
