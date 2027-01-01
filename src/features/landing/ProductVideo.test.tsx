import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProductVideo } from './ProductVideo'

const play = vi.fn()

describe('ProductVideo', () => {
  beforeEach(() => {
    play.mockReset().mockResolvedValue(undefined)
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play)
  })

  const setup = () => render(<ProductVideo />, { wrapper: MemoryRouter }).container.querySelector('video')!

  it('loads nothing but the poster before the first click, and offers captions', () => {
    const video = setup()
    expect(video).toHaveAttribute('preload', 'none')
    expect(video.querySelector('track')).toHaveAttribute('srclang', 'fr')
    expect(play).not.toHaveBeenCalled()
  })

  it('plays on click, then invites to create an account at the end', () => {
    const video = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Lire la vidéo de présentation' }))
    expect(play).toHaveBeenCalledOnce()
    expect(video).toHaveAttribute('controls')
    fireEvent.ended(video)
    expect(screen.getByRole('link', { name: 'Créer mon espace' })).toHaveAttribute('href', '/register')
    fireEvent.click(screen.getByRole('button', { name: 'Revoir la vidéo' }))
    expect(play).toHaveBeenCalledTimes(2)
  })
})
