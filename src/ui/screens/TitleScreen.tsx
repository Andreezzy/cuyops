import { motion } from 'motion/react'
import { useState } from 'react'
import { DECKS } from '../../content/world.ts'
import type { DeckId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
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
            <Cuy mood="normal" size={116} />
            <div>
              <h1 className="px-title logo">CuyOps</h1>
              <p className="pitch">
                Arma con cartas la arquitectura AWS de tu cliente y sobrevive una semana de tráfico real. Gana más de lo
                que gastas, aguanta el Black Friday y resiste cuando caiga una zona.
              </p>
            </div>
          </motion.div>

          <section className="decks" aria-label="Mazo inicial">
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
                <span className="muted small deck-option-meta">
                  Caja: <span className="num gold">${DECKS[id].cash}</span> · {DECKS[id].difficulty}
                </span>
              </button>
            ))}
          </section>

          <div className="title-actions">
            <label className="seed-input" title="Semilla opcional para jugar o compartir la misma partida">
              <span className="seed-tag">Semilla</span>
              <input
                value={seed}
                onChange={(e) => setSeed(e.target.value.toUpperCase())}
                placeholder="Aleatoria"
                maxLength={12}
              />
            </label>
            <button type="button" className="btn btn-primary btn-big" onClick={() => start(seed || randomSeed(), deck)}>
              Nueva partida
            </button>
            <button type="button" className="btn btn-big" onClick={() => start('DEMO', 'corporativo')}>
              Modo demo
            </button>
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
                <strong className="gold">ganancia = atendidas × pago × Satisfacción − costos</strong>. Si cierras un
                contrato en negativo, la empresa quiebra.
              </li>
              <li>
                <strong>3. Configura y arma equipo:</strong> compra servicios, aplica hasta 2 configuraciones por carta
                (Multi-AZ, PITR, familias EC2…) y suma comodines a tu Equipo.
              </li>
              <li>
                <strong>4. Defiende incidentes:</strong> CloudWatch y GuardDuty anticipan eventos sorpresa; al final ves
                qué dominios de <strong>Cloud Practitioner</strong> dominaste.
              </li>
            </ol>
          </div>

          <div className="how-catalog-cta">
            <span className="muted small">¿Quieres conocer los 42 servicios, el Equipo y probar configuraciones?</span>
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
