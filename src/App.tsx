import { MotionConfig } from 'motion/react'
import { useGame } from './store/game.ts'
import { TopBar } from './ui/components/TopBar.tsx'
import { ContractScreen } from './ui/screens/ContractScreen.tsx'
import { EndScreen } from './ui/screens/EndScreen.tsx'
import { ReviewScreen } from './ui/screens/ReviewScreen.tsx'
import { ShopScreen } from './ui/screens/ShopScreen.tsx'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'

export default function App() {
  const run = useGame((s) => s.run)
  const simDays = useGame((s) => s.simDays)

  let screen
  if (!run) screen = <TitleScreen />
  else if (run.phase === 'contrato' || simDays) screen = <ContractScreen run={run} />
  else if (run.phase === 'revision') screen = <ReviewScreen run={run} />
  else if (run.phase === 'tienda') screen = <ShopScreen run={run} />
  else screen = <EndScreen run={run} />

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {run && run.phase !== 'victoria' && run.phase !== 'derrota' && <TopBar run={run} />}
        <main>{screen}</main>
      </div>
    </MotionConfig>
  )
}
