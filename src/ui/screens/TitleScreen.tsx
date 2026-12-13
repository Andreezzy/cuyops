import { motion } from 'motion/react'
import { useState } from 'react'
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
  const { enabled: tips, reset: resetTips, setEnabled: setTips } = useTutorial()
  const { muted, toggleMuted } = useSound()
  const [deck, setDeck] = useState<DeckId>('corporativo')
  const [seed, setSeed] = useState('')

  return (
    <div className="title-screen">
      <motion.div
        className="title-hero"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
      >
        <Cuy mood="normal" size={180} />
        <div>
          <h1 className="px-title logo">CuyOps</h1>
          <p className="pitch">
            Arma con cartas la arquitectura de AWS que pide tu cliente y mira cómo sobrevive una semana de tráfico
            real. Gana más de lo que gastas, aguanta el Black Friday y no te caigas cuando falle una zona.
          </p>
        </div>
      </motion.div>

      <section className="px-panel how">
        <div className="panel-title">Cómo se juega</div>
        <ol>
          <li>En el Tablero de guardia eliges cliente. Cada contrato dura 6 días: 3 despliegues de 2 días.</li>
          <li>Antes de cada despliegue coloca hasta 4 cartas en el diagrama. Las cartas se quedan.</li>
          <li>
            Cada día se simula: <strong className="gold">ganancia = atendidas × pago × Satisfacción − costos</strong>.
          </li>
          <li>Cubre pilares de Well-Architected, cumple requisitos y arma combos reales para subir la Satisfacción.</li>
          <li>
            Empiezas con una arquitectura clásica. En la tienda compras servicios y <strong>configuraciones</strong> para
            cada carta: backup, Multi-AZ, versionado, MFA… Si la caja queda en negativo, quiebras.
          </li>
          <li>
            Cada día puede llegar un <strong>evento sorpresa</strong> (DROP TABLE, ransomware, una AZ caída…). Solo lo
            aguantas si configuraste la defensa. CloudWatch y GuardDuty te avisan un día antes.
          </li>
          <li>Supera las metas y a los 3 jefes. Al final ves qué dominios del examen Cloud Practitioner dominaste.</li>
        </ol>
      </section>

      <section className="decks" aria-label="Mazo inicial">
        {(Object.keys(DECKS) as DeckId[]).map((id) => (
          <button
            key={id}
            type="button"
            className={`deck-option px-panel ${deck === id ? 'is-selected' : ''}`}
            onClick={() => setDeck(id)}
            aria-pressed={deck === id}
          >
            <Sprite name={DECK_ART[id]} size={64} />
            <strong>{DECKS[id].name}</strong>
            <span className="small">{DECKS[id].description}</span>
            <span className="muted small">
              Caja inicial: <span className="num gold">${DECKS[id].cash}</span> · {DECKS[id].difficulty}
            </span>
          </button>
        ))}
      </section>

      <div className="title-actions">
        <label className="seed-input">
          Semilla (opcional)
          <input value={seed} onChange={(e) => setSeed(e.target.value.toUpperCase())} placeholder="Aleatoria" />
        </label>
        <button type="button" className="btn btn-primary btn-big" onClick={() => start(seed || randomSeed(), deck)}>
          Nueva partida
        </button>
        <button
          type="button"
          className="btn btn-big"
          onClick={() => {
            resetTips()
            start(TUTORIAL_SEED, TUTORIAL_DECK)
          }}
          title="Una partida preparada en la que el cuy te explica cada parte la primera vez que aparece"
        >
          Tutorial
        </button>
        <button type="button" className="btn btn-big" onClick={() => start('DEMO', 'corporativo')}>
          Modo demo
        </button>
        <label className="tips-toggle">
          <input type="checkbox" checked={tips} onChange={(e) => setTips(e.target.checked)} />
          Consejos del cuy
        </label>
        <label className="tips-toggle">
          <input type="checkbox" checked={!muted} onChange={toggleMuted} />
          Sonido
        </label>
      </div>

      <p className="disclaimer">
        Proyecto educativo para el Hackathon AWS desde Cero. No está afiliado a Amazon Web Services. Costos y
        capacidades relativos y simplificados. Arte generado con IA.
      </p>
    </div>
  )
}
