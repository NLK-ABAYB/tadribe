import { cn } from '@/lib/utils'

type Hair = 'short' | 'bob' | 'bun' | 'curly' | 'scarf' | 'bald'

interface Look {
  skin: string
  hair: Hair
  hairColor: string
  top: string
  glasses?: boolean
  beard?: boolean
}

export type PersonName = 'ines' | 'paul' | 'awa' | 'samira' | 'marc' | 'lea'

const LOOKS: Record<PersonName, Look> = {
  ines: { skin: '#E9B08A', hair: 'bob', hairColor: '#4A2C20', top: '#F8A04F' },
  paul: { skin: '#F4CBAA', hair: 'short', hairColor: '#B5622F', top: '#EFE6D2', glasses: true },
  awa: { skin: '#8A5538', hair: 'curly', hairColor: '#2B1B16', top: '#F3D9A4' },
  samira: { skin: '#D99C74', hair: 'scarf', hairColor: '#7FAE92', top: '#3F7D64' },
  marc: { skin: '#C98A62', hair: 'bald', hairColor: '#3A2A22', top: '#D96F45', beard: true },
  lea: { skin: '#F6D3B5', hair: 'bun', hairColor: '#D9A441', top: '#A9CBB2' },
}

function HairBack({ hair, hairColor }: Look) {
  if (hair === 'bob') return <path d="M29 58c0-24 13-37 31-37s31 13 31 37v22c0 5-8 6-12 6H41c-4 0-12-1-12-6Z" fill={hairColor} />
  if (hair === 'bun')
    return (
      <g fill={hairColor}>
        <circle cx="60" cy="16" r="12" />
        <circle cx="60" cy="50" r="30" />
      </g>
    )
  if (hair === 'curly')
    return (
      <g fill={hairColor}>
        <circle cx="38" cy="42" r="15" />
        <circle cx="50" cy="29" r="15" />
        <circle cx="70" cy="29" r="15" />
        <circle cx="82" cy="42" r="15" />
        <circle cx="34" cy="58" r="12" />
        <circle cx="86" cy="58" r="12" />
      </g>
    )
  if (hair === 'scarf') return <path d="M27 56c0-22 14-36 33-36s33 14 33 36c0 20 4 32 6 44H21c2-12 6-24 6-44Z" fill={hairColor} />
  return null
}

function HairFront({ hair, hairColor }: Look) {
  if (hair === 'short') return <path d="M34 52c-3-20 9-31 27-31 16 0 28 10 25 31-4-9-10-14-18-14-13 2-26 1-34 14Z" fill={hairColor} />
  if (hair === 'bob') return <path d="M34 54c0-20 11-30 26-30s26 10 26 30c-10-3-18-9-23-17-5 9-15 15-29 17Z" fill={hairColor} />
  if (hair === 'bun') return <path d="M34 50c2-17 12-26 26-26s24 9 26 26c-14-2-22-8-26-14-4 6-12 12-26 14Z" fill={hairColor} />
  if (hair === 'curly')
    return (
      <g fill={hairColor}>
        <circle cx="46" cy="34" r="9" />
        <circle cx="60" cy="31" r="10" />
        <circle cx="74" cy="34" r="9" />
      </g>
    )
  if (hair === 'scarf')
    return <path fillRule="evenodd" d="M60 22c18 0 30 13 30 33 0 19-13 33-30 33S30 74 30 55c0-20 12-33 30-33Zm0 14c-13 0-21 8-21 21s9 24 21 24 21-11 21-24-8-21-21-21Z" fill={hairColor} />
  return null
}

function Figure({ look }: { look: Look }) {
  const ink = '#1B2E27'
  return (
    <>
      <HairBack {...look} />
      <path d="M12 142c0-30 18-44 48-44s48 14 48 44v70H12Z" fill={look.top} />
      {look.hair !== 'scarf' && <path d="M49 78h22v20c0 7-5 11-11 11s-11-4-11-11Z" fill={look.skin} />}
      <circle cx="60" cy="57" r="27" fill={look.skin} />
      {look.beard && <path d="M34 60c2 18 13 27 26 27s24-9 26-27c-5 7-9 9-14 9-8-4-16-4-24 0-5 0-9-2-14-9Z" fill={look.hairColor} />}
      <HairFront {...look} />
      {look.hair === 'scarf' && <path d="M34 86c12 12 40 12 52 0l9 18c-18 14-52 14-70 0Z" fill={look.hairColor} />}
      <circle cx="51" cy="58" r="2.6" fill={ink} />
      <circle cx="69" cy="58" r="2.6" fill={ink} />
      <path d="M53 70c4 4 10 4 14 0" fill="none" stroke={look.beard ? '#F6D3B5' : ink} strokeWidth="2.6" strokeLinecap="round" />
      {look.glasses && (
        <g fill="none" stroke={ink} strokeWidth="2">
          <circle cx="50" cy="58" r="8" />
          <circle cx="70" cy="58" r="8" />
          <path d="M58 58h4" />
        </g>
      )}
    </>
  )
}

export function PersonAvatar({ name, className }: { name: PersonName; className?: string }) {
  return (
    <svg viewBox="4 6 112 112" aria-hidden="true" className={cn('h-10 w-10 shrink-0 rounded-full bg-accent', className)}>
      <Figure look={LOOKS[name]} />
    </svg>
  )
}

const GROUP: { name: PersonName; x: number; y: number }[] = [
  { name: 'paul', x: 70, y: 0 },
  { name: 'samira', x: 180, y: 6 },
  { name: 'marc', x: 290, y: 0 },
  { name: 'lea', x: 10, y: 48 },
  { name: 'awa', x: 125, y: 52 },
  { name: 'ines', x: 238, y: 50 },
]

export function PeopleGroup({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 420 190" aria-hidden="true" className={className}>
      {GROUP.map(({ name, x, y }) => (
        <g key={name} transform={`translate(${x} ${y})`}>
          <Figure look={LOOKS[name]} />
        </g>
      ))}
    </svg>
  )
}
