import { useEffect } from 'react'
import { allCards } from '../engine/simulate.ts'
import { useGame } from '../store/game.ts'
import { play } from './sound.ts'

const BUTTONS = '.btn, .btn-x, .btn-type, .btn-toggle, .btn-mini'

/** Sonidos que dependen de cambios en la partida (colocar, desplegar, comprar, ganar…) y de los clics. */
export function useGameSounds() {
  useEffect(() => {
    const unsubscribe = useGame.subscribe((state, prev) => {
      const run = state.run
      const before = prev.run
      if (!run || !before) return
      const sameDeploy =
        run.phase === 'contrato' && before.phase === 'contrato' && run.round.deployIndex === before.round.deployIndex
      const cards = allCards(run.round.board).length
      const cardsBefore = allCards(before.round.board).length
      if (sameDeploy && cards > cardsBefore) play('place')
      else if (sameDeploy && cards < cardsBefore) play('unplace')
      if (state.simDays && !prev.simDays) play('deploy')
      // Al cerrar la simulación del último despliegue aparece la revisión del contrato.
      if (prev.simDays && !state.simDays && run.phase === 'revision' && run.review) {
        play(run.review.won ? 'win' : 'lose')
      }
      if (run.phase === 'tienda' && before.phase === 'tienda' && run.cash < before.cash) {
        play(run.team.length > before.team.length ? 'hire' : 'buy')
      }
      if (run.phase === 'victoria' && before.phase !== 'victoria') play('victory')
      if (run.phase === 'derrota' && before.phase !== 'derrota') play('defeat')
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
