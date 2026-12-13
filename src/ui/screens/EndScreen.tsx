import { motion } from 'motion/react'
import type { RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { AnimatedNumber } from '../components/AnimatedNumber.tsx'
import { Cuy } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

export function EndScreen({ run }: { run: RunState }) {
  const quit = useGame((s) => s.quit)
  const won = run.phase === 'victoria'
  return (
    <motion.div className="end-screen" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
      <Cuy mood={won ? 'feliz' : 'dormido'} size={140} />
      <h1 className="px-title big">{won ? '¡Sobreviviste a la guardia!' : 'Fin de la guardia'}</h1>
      <p className="pitch">
        {won
          ? 'Tu arquitectura aguantó los tres incidentes.'
          : run.endReason === 'quiebra'
            ? 'La caja de la empresa quedó en negativo: quiebra.'
            : 'Un contrato quedó por debajo de la meta y ya no tenías presupuesto de errores.'}
      </p>
      <div className="end-total num">
        <span>Valor de la empresa (caja final)</span>
        <AnimatedNumber value={run.cash} format={fmtMoney} duration={1.5} />
      </div>
      <p className="muted">
        Semilla <strong>{run.seed}</strong> · mazo {run.deckId}
      </p>
      <ol className="history">
        {run.history.map((h, i) => (
          <li key={i} className={h.skipped ? 'muted' : h.won ? 'pos' : 'neg'}>
            {h.skipped ? h.name : `${h.name}: ${fmtMoney(h.profit)} / ${fmtMoney(h.target)} ${h.won ? '✓' : '✗'}`}
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn-primary btn-big" onClick={quit} autoFocus>
        Volver al inicio
      </button>
    </motion.div>
  )
}
