import { motion } from 'motion/react'
import { useState } from 'react'
import { DECKS } from '../../content/world.ts'
import type { DeckId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'

const randomSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase()

export function TitleScreen() {
  const start = useGame((s) => s.start)
  const [deck, setDeck] = useState<DeckId>('corporativo')
  const [seed, setSeed] = useState('')

  return (
    <div className="title-screen">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="title-hero">
        <h1>Arquitecto de Guardia</h1>
        <p className="pitch">
          Arma con cartas la arquitectura de AWS que pide tu cliente y mira cómo sobrevive una semana de
          tráfico real. Gana más de lo que gastas, aguanta el Black Friday y no te caigas cuando falle una
          zona.
        </p>
      </motion.div>

      <section className="panel how">
        <h2>Cómo se juega</h2>
        <ol>
          <li>Cada contrato dura 6 días: tienes 3 despliegues de 2 días.</li>
          <li>Antes de cada despliegue coloca hasta 4 cartas en el diagrama. Las cartas se quedan.</li>
          <li>
            Cada día se simula: <strong>ganancia = atendidas × pago × Satisfacción − costos − multas</strong>.
          </li>
          <li>Cubre pilares de Well-Architected, cumple los requisitos y arma combos reales para subir la Satisfacción.</li>
          <li>Supera la meta de ganancia, compra mejoras en la tienda y vence a los 3 incidentes.</li>
        </ol>
      </section>

      <section className="decks" aria-label="Mazo inicial">
        {(Object.keys(DECKS) as DeckId[]).map((id) => (
          <button
            key={id}
            type="button"
            className={`deck-option ${deck === id ? 'is-selected' : ''}`}
            onClick={() => setDeck(id)}
            aria-pressed={deck === id}
          >
            <span className="deck-emoji">{DECKS[id].emoji}</span>
            <strong>{DECKS[id].name}</strong>
            <span>{DECKS[id].description}</span>
            <span className="muted small">Créditos iniciales: ₵{DECKS[id].credits}</span>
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
        <button type="button" className="btn btn-big" onClick={() => start('DEMO', 'corporativo')}>
          Modo demo
        </button>
      </div>

      <p className="disclaimer">
        Proyecto educativo creado para el Hackathon AWS desde Cero. No está afiliado a Amazon Web Services. Los
        costos y capacidades del juego son relativos y simplificados; no son precios reales.
      </p>
    </div>
  )
}
