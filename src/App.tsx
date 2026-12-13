import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import type { DeckId } from './engine/types.ts'
import { useGame } from './store/game.ts'
import { TopBar } from './ui/components/TopBar.tsx'
import { TutorialCoach } from './ui/components/TutorialCoach.tsx'
import { useGameSounds } from './ui/useGameSounds.ts'
import { ContractScreen } from './ui/screens/ContractScreen.tsx'
import { EndScreen } from './ui/screens/EndScreen.tsx'
import { GuardBoardScreen } from './ui/screens/GuardBoardScreen.tsx'
import { ReviewScreen } from './ui/screens/ReviewScreen.tsx'
import { ShopScreen } from './ui/screens/ShopScreen.tsx'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'

const DECK_IDS: DeckId[] = ['startup', 'corporativo', 'fintech']

/** `?semilla=DEMO&mazo=corporativo&contrato=0` inicia una partida directamente (útil para compartir y grabar). */
function useUrlStart() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const seed = params.get('semilla')
    if (!seed) return
    const deckParam = params.get('mazo')
    const deck = DECK_IDS.find((d) => d === deckParam) ?? 'corporativo'
    const game = useGame.getState()
    game.start(seed.toUpperCase(), deck)
    const contract = params.get('contrato')
    if (contract !== null) game.choose(Number(contract))
    window.history.replaceState(null, '', window.location.pathname)
  }, [])
}

export default function App() {
  const run = useGame((s) => s.run)
  const simDays = useGame((s) => s.simDays)
  useUrlStart()
  useGameSounds()

  let screen
  const fit = !!run && (run.phase === 'contrato' || !!simDays)
  if (!run) screen = <TitleScreen />
  else if (run.phase === 'seleccion') screen = <GuardBoardScreen run={run} />
  else if (run.phase === 'contrato' || simDays) screen = <ContractScreen run={run} />
  else if (run.phase === 'revision') screen = <ReviewScreen run={run} />
  else if (run.phase === 'tienda') screen = <ShopScreen run={run} />
  else screen = <EndScreen run={run} />

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {run && run.phase !== 'victoria' && run.phase !== 'derrota' && <TopBar run={run} />}
        <main className={fit ? 'is-fit' : ''}>{screen}</main>
        <TutorialCoach run={run} simDays={simDays} />
      </div>
    </MotionConfig>
  )
}
