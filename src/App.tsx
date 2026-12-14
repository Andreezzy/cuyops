import { MotionConfig } from 'motion/react'
import { useGame } from './store/game.ts'
import { TopBar } from './ui/components/TopBar.tsx'
import { TutorialCoach } from './ui/components/TutorialCoach.tsx'
import { LevelScreen } from './ui/screens/LevelScreen.tsx'
import { EndScreen } from './ui/screens/EndScreen.tsx'
import { MapScreen } from './ui/screens/MapScreen.tsx'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'
import { useGameSounds } from './ui/useGameSounds.ts'

export default function App() {
  const campaign = useGame((s) => s.campaign)
  const onTitle = useGame((s) => s.onTitle)
  const onMap = useGame((s) => s.onMap)
  const endOpen = useGame((s) => s.endOpen)
  useGameSounds()

  const title = onTitle || !campaign
  let screen
  let mainClass = ''
  if (title) {
    screen = <TitleScreen />
    mainClass = 'is-title-fit'
  } else if (endOpen) {
    screen = <EndScreen campaign={campaign} />
  } else if (campaign.play && !onMap) {
    screen = <LevelScreen campaign={campaign} play={campaign.play} />
    mainClass = 'is-fit'
  } else {
    screen = <MapScreen campaign={campaign} />
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {!title && <TopBar campaign={campaign} />}
        <main className={mainClass}>{screen}</main>
        {!title && <TutorialCoach campaign={campaign} />}
      </div>
    </MotionConfig>
  )
}
