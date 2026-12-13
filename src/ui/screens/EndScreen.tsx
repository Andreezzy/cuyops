import { motion } from 'motion/react'
import { DOMAINS, INCIDENTS } from '../../content/incidents.ts'
import type { ExamDomain, RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { AnimatedNumber } from '../components/AnimatedNumber.tsx'
import { Cuy } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

export function EndScreen({ run }: { run: RunState }) {
  const quit = useGame((s) => s.quit)
  const won = run.phase === 'victoria'
  // Resumen por dominio del examen Cloud Practitioner: qué eventos defendiste y cuáles te golpearon.
  const domains = (Object.keys(DOMAINS) as ExamDomain[]).map((domain) => {
    const records = run.incidentLog.filter((r) => r.outcome !== 'no_aplica' && INCIDENTS[r.id].domain === domain)
    return {
      domain,
      ok: records.filter((r) => r.outcome === 'defendido').length,
      hit: records.filter((r) => r.outcome === 'golpe').length,
      missed: [...new Set(records.filter((r) => r.outcome === 'golpe').map((r) => INCIDENTS[r.id].name))],
    }
  })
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
      {run.incidentLog.length > 0 && (
        <section className="px-panel domains">
          <h2>Tu examen de guardia (dominios de Cloud Practitioner)</h2>
          <ul>
            {domains.map((d) => (
              <li key={d.domain}>
                <strong>{DOMAINS[d.domain]}</strong>
                <span className="num">
                  <span className="pos">{d.ok} defendidos</span> · <span className={d.hit > 0 ? 'neg' : 'muted'}>{d.hit} golpes</span>
                </span>
                {d.missed.length > 0 && <span className="small muted">Para repasar: {d.missed.join(', ')}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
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
