import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Play, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type State = 'idle' | 'playing' | 'ended'

/** Presentation video, rendered from `video/`. Nothing but the poster is loaded before the first click. */
export function ProductVideo({ className }: { className?: string }) {
  const video = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<State>('idle')

  function play() {
    if (!video.current) return
    if (video.current.ended) video.current.currentTime = 0
    setState('playing')
    void video.current.play().catch(() => setState('idle'))
  }

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border bg-primary shadow-[0_34px_80px_-40px_hsl(var(--primary)/0.6)]', className)}>
      <video
        ref={video}
        className="block aspect-video w-full"
        poster="/video/tadribe-affiche.jpg"
        preload="none"
        playsInline
        controls={state === 'playing'}
        onPlay={() => setState('playing')}
        onEnded={() => {
          if (document.fullscreenElement) void document.exitFullscreen()
          setState('ended')
        }}
      >
        <source src="/video/tadribe.mp4" type="video/mp4" />
        <track kind="captions" srcLang="fr" label="Français" src="/video/tadribe.vtt" />
      </video>

      {state === 'idle' && (
        <button
          type="button"
          onClick={play}
          aria-label="Lire la vidéo de présentation"
          className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none"
        >
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-apricot text-foreground shadow-lg transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-ring motion-reduce:transition-none sm:h-24 sm:w-24">
            <Play className="ml-1 h-9 w-9 fill-current" aria-hidden="true" />
          </span>
        </button>
      )}

      {state === 'ended' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-primary p-5 text-center text-primary-foreground sm:gap-6">
          <p className="font-display text-xl font-semibold sm:text-4xl">À vous d’essayer, pendant un mois</p>
          <Button asChild size="lg" variant="apricot">
            <Link to="/register">Créer mon espace</Link>
          </Button>
          <button type="button" onClick={play} className="flex items-center gap-2 text-sm underline-offset-4 hover:underline">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Revoir la vidéo
          </button>
        </div>
      )}
    </div>
  )
}
