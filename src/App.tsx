import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { activeGame, useGame } from './store/game.ts'
import { useSession } from './store/session.ts'
import { TopBar } from './ui/components/TopBar.tsx'
import { CloudConflictDialog } from './ui/components/OnlineDialogs.tsx'
import { TutorialCoach } from './ui/components/TutorialCoach.tsx'
import { LevelScreen } from './ui/screens/LevelScreen.tsx'
import { BookScreen } from './ui/screens/BookScreen.tsx'
import { EndScreen } from './ui/screens/EndScreen.tsx'
import { MapScreen } from './ui/screens/MapScreen.tsx'
import { ShopScreen } from './ui/screens/ShopScreen.tsx'
import { TitleScreen } from './ui/screens/TitleScreen.tsx'
import { useGameSounds } from './ui/useGameSounds.ts'

export default function App() {
  const game = useGame((s) => activeGame(s))
  const mode = useGame((s) => s.mode)
  const onTitle = useGame((s) => s.onTitle)
  const onMap = useGame((s) => s.onMap)
  const mapView = useGame((s) => s.mapView)
  const endOpen = useGame((s) => s.endOpen)
  useGameSounds()
  // Si se vuelve de la pantalla de inicio de sesión de Cognito, termina el inicio de sesión.
  useEffect(() => {
    void useSession.getState().completeFromUrl()
  }, [])

  const title = onTitle || !game
  let screen
  let mainClass = ''
  if (title) {
    screen = <TitleScreen />
    mainClass = 'is-title-fit'
  } else if (mode === 'libre') {
    // El modo libre no tiene mapa: el cliente en curso, el Libro o la Tienda.
    if (mapView === 'libro') screen = <BookScreen campaign={game} />
    else if (mapView === 'tienda') screen = <ShopScreen campaign={game} />
    else if (game.play) screen = <LevelScreen campaign={game} play={game.play} />
    mainClass = 'is-fit'
  } else if (endOpen) {
    screen = <EndScreen campaign={game} />
  } else if (game.play && !onMap) {
    screen = <LevelScreen campaign={game} play={game.play} />
    mainClass = 'is-fit'
  } else if (mapView === 'libro') {
    screen = <BookScreen campaign={game} />
    mainClass = 'is-fit'
  } else if (mapView === 'tienda') {
    screen = <ShopScreen campaign={game} />
    mainClass = 'is-fit'
  } else {
    screen = <MapScreen campaign={game} />
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app">
        {!title && <TopBar campaign={game} />}
        <main className={mainClass}>{screen}</main>
        {!title && <TutorialCoach campaign={game} />}
        <CloudConflictDialog />
      </div>
    </MotionConfig>
  )
}
