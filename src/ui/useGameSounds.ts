import { useEffect } from 'react'
import { activeGame, useGame } from '../store/game.ts'
import { startMusic, stopMusic } from './music.ts'
import { play, useSound } from './sound.ts'

const BUTTONS =
  '.btn, .choice, .service-btn, .node-card, .level-tile, .book-card, .book-bookmark, .shop-slot'

/** Música de fondo: empieza con el primer gesto del usuario (lo exigen los navegadores) y se apaga con «♫». */
function useMusic() {
  const musicOn = useSound((s) => s.musicOn)
  useEffect(() => {
    if (!musicOn) {
      stopMusic()
      return
    }
    const start = () => startMusic()
    const activated = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
      .userActivation
    if (activated?.hasBeenActive) start()
    window.addEventListener('pointerdown', start, { once: true })
    window.addEventListener('keydown', start, { once: true })
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
    }
  }, [musicOn])
}

/** Sonidos que dependen de cambios en la campaña (colocar, correr un día, aprender, ganar…) y de los clics. */
export function useGameSounds() {
  useMusic()
  useEffect(() => {
    const unsubscribe = useGame.subscribe((state, prev) => {
      const c = activeGame(state)
      const before = activeGame(prev)
      if (!c || !before) return
      if (c.play && before.play && c.play.levelId === before.play.levelId) {
        if (c.play.board.length > before.play.board.length) play('place')
        else if (c.play.board.length < before.play.board.length) play('unplace')
      }
      if (c.owned.length > before.owned.length) play('buy')
      if (state.report && !prev.report) {
        const day = state.report
        play('deploy')
        if (day.event)
          setTimeout(() => play(day.event?.outcome === 'defendido' ? 'shield' : 'alarm'), 350)
        setTimeout(
          () => play(day.state === 'verde' ? 'coin' : day.state === 'rojo' ? 'collapse' : 'loss'),
          700,
        )
      }
      // Al cerrar el reporte del último día aparece el resultado del nivel.
      if (prev.report && !state.report && c.play && c.play.status !== 'jugando') {
        play(c.play.status === 'ganado' ? 'victory' : 'defeat')
      }
    })
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest(BUTTONS)) play('click')
    }
    document.addEventListener('click', onClick)
    return () => {
      unsubscribe()
      document.removeEventListener('click', onClick)
    }
  }, [])
}
