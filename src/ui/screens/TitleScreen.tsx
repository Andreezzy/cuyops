import { motion } from 'motion/react'
import { useState } from 'react'
import { CARD_IDS } from '../../content/cards.ts'
import { DECKS } from '../../content/world.ts'
import type { DeckId } from '../../engine/types.ts'
import { TUTORIAL_DECK, TUTORIAL_SEED } from '../../content/tutorial.ts'
import { useGame } from '../../store/game.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { useSound } from '../sound.ts'
import { Cuy, Sprite } from '../components/Sprite.tsx'

const randomSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase()

const DECK_ART: Record<DeckId, string> = {
  startup: 'cuy-feliz',
  corporativo: 'carta-computo',
  fintech: 'carta-seguridad',
}

export function TitleScreen() {
  const start = useGame((s) => s.start)
  const openCatalog = useGame((s) => s.openCatalog)
  const { enabled: tips, reset: resetTips, setEnabled: setTips } = useTutorial()
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  const [deck, setDeck] = useState<DeckId>('corporativo')
  const [seed, setSeed] = useState('')

  return (
    <div className="title-screen">
      <div className="title-grid">
        <div className="title-play-col">
          <motion.div
            className="title-hero"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            <Cuy mood="normal" size={112} />
            <div className="title-hero-copy">
              <h1 className="px-title logo">CuyOps</h1>
              <p className="pitch">
                Arma con cartas la arquitectura AWS de tu cliente y sobrevive una semana de tráfico real. Gana más de lo
                que gastas, aguanta el Black Friday y resiste cuando caiga una zona.
              </p>
            </div>
          </motion.div>

          <section className="decks-section" aria-labelledby="decks-heading">
            <div className="section-eyebrow">
              <span id="decks-heading">Elige tu mazo inicial</span>
              <span className="section-eyebrow-hint">3 perfiles de cliente</span>
            </div>
            <div className="decks">
              {(Object.keys(DECKS) as DeckId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`deck-option px-panel ${deck === id ? 'is-selected' : ''}`}
                  onClick={() => setDeck(id)}
                  aria-pressed={deck === id}
                >
                  <div className="deck-option-head">
                    <Sprite name={DECK_ART[id]} size={44} />
                    <strong>{DECKS[id].name}</strong>
                  </div>
                  <span className="small deck-option-desc">{DECKS[id].description}</span>
                  <span className="small deck-option-meta">
                    <span className="muted">
                      Caja: <span className="num gold">${DECKS[id].cash}</span>
                    </span>
                    <span className="deck-diff">{DECKS[id].difficulty}</span>
                  </span>
                </button>
              ))}
            </div>
          </section>

          <div className="title-launch">
            <div className="title-actions">
              <button
                type="button"
                className="btn btn-primary btn-big btn-launch-main"
                onClick={() => start(seed || randomSeed(), deck)}
              >
                Nueva partida
              </button>
              <button
                type="button"
                className="btn btn-big btn-tutorial"
                onClick={() => {
                  resetTips()
                  start(TUTORIAL_SEED, TUTORIAL_DECK)
                }}
                title="Partida guiada paso a paso en la que el cuy explica cada mecánica la primera vez que aparece"
              >
                Tutorial guiado
              </button>
              <button
                type="button"
                className="btn btn-big"
                onClick={() => start('DEMO', 'corporativo')}
                title="Inicia directamente con la semilla fija DEMO"
              >
                Modo demo
              </button>
            </div>

            <div className="title-prefs" role="group" aria-label="Opciones de partida">
              <label className="seed-input" title="Semilla opcional para repetir o compartir la misma partida">
                <span className="seed-tag">Semilla</span>
                <input
                  value={seed}
                  onChange={(e) => setSeed(e.target.value.toUpperCase())}
                  placeholder="ALEATORIA"
                  maxLength={12}
                />
              </label>

              <div className="title-toggles">
                <button
                  type="button"
                  role="switch"
                  aria-checked={tips}
                  className={`px-toggle ${tips ? 'is-on' : ''}`}
                  onClick={() => setTips(!tips)}
                  title="Mostrar u ocultar los consejos contextuales del cuy durante la partida"
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {tips ? '✓' : ''}
                  </span>
                  <span>Consejos del cuy</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!muted}
                  className={`px-toggle ${!muted ? 'is-on' : ''}`}
                  onClick={toggleMuted}
                  title={muted ? 'Activar efectos de sonido chiptune' : 'Silenciar efectos de sonido'}
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {!muted ? '♪' : '×'}
                  </span>
                  <span>Sonido</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={musicOn}
                  className={`px-toggle ${musicOn ? 'is-on' : ''}`}
                  onClick={toggleMusic}
                  title={musicOn ? 'Apagar la música de fondo' : 'Encender la música de fondo'}
                >
                  <span className="px-toggle-box" aria-hidden="true">
                    {musicOn ? '♫' : '×'}
                  </span>
                  <span>Música</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <aside className="px-panel how" aria-label="Cómo se juega y catálogo">
          <div>
            <div className="panel-title">Cómo se juega</div>
            <ol className="how-steps">
              <li>
                <strong>1. Elige contrato (6 días):</strong> cada ronda son 3 despliegues de 2 días. Coloca hasta 4
                cartas por turno; tu arquitectura persiste toda la semana.
              </li>
              <li>
                <strong>2. Cuida la caja:</strong>{' '}
                <strong className="gold">ganancia = atendidas × pago × Satisfacción − costos</strong>. Si la caja de
                la empresa queda por debajo de $0, quiebras.
              </li>
              <li>
                <strong>3. Configura y arma equipo:</strong> compra servicios, desbloquea tipos EC2 e interruptores
                (Multi-AZ, Spot), equipa configuraciones y suma a tu Equipo.
              </li>
              <li>
                <strong>4. Defiende incidentes:</strong> CloudWatch y GuardDuty anticipan eventos sorpresa; al final ves
                qué dominios de <strong>Cloud Practitioner</strong> dominaste.
              </li>
              <li>
                <strong>5. Gana:</strong> cumple los 9 contratos y vence a los 3 jefes. Fallar una meta gasta un corazón.
              </li>
            </ol>
          </div>

          <div className="how-catalog-cta">
            <span className="muted small">¿Quieres conocer los {CARD_IDS.length} servicios, el Equipo y probar configuraciones?</span>
            <button type="button" className="btn btn-big btn-catalog btn-full" onClick={openCatalog}>
              Manual de cartas · Visor 3D
            </button>
          </div>
        </aside>
      </div>

      <p className="disclaimer">
        Proyecto educativo para el Hackathon AWS desde Cero · No afiliado a Amazon Web Services · Costos y capacidades
        relativos y simplificados · Arte generado con IA.
      </p>
    </div>
  )
}
