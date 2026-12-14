import { motion } from 'motion/react'
import { EVENTS } from '../../content/events.ts'
import { NOTES } from '../../content/notes.ts'
import type { BlockId, DayResult } from '../../engine/types.ts'
import { STATE_INFO, fmtInt, fmtMoney, fmtPct } from '../format.ts'
import { AnimatedNumber } from './AnimatedNumber.tsx'
import { Sprite } from './Sprite.tsx'
import { focusOnMount } from '../focus.ts'

const BLOCK_NAME: Record<BlockId, string> = { madrugada: 'Madrugada', dia: 'Día', noche: 'Noche' }
const BOTTLENECK: Record<string, string> = {
  computo: 'Faltó cómputo',
  bd: 'Faltó base de datos',
  archivos: 'Problema con los archivos',
}

/** Qué se cayó en una franja con falla: la base dañada, una zona entera o un servidor. */
function failureLabel(day: DayResult): string {
  if (day.notes.includes('bd_danada')) return 'Base dañada'
  if (day.notes.includes('zona_caida')) return 'Zona caída'
  return 'Servidor caído'
}

interface Props {
  day: DayResult
  ended: boolean
  onClose: () => void
  /** Si hay un servidor dañado: reemplazarlo desde el reporte. */
  onReplace?: (() => void) | undefined
}

/** Reporte de un día: tráfico por bloque, métricas, evento, factura y explicaciones. */
export function DayReport({ day, ended, onClose, onReplace }: Props) {
  const info = STATE_INFO[day.state]
  const ev = day.event ? EVENTS[day.event.id] : null
  const maxDemand = Math.max(...day.blocks.map((b) => b.demand), 1)
  return (
    <div className="overlay" role="presentation">
      <motion.div
        className={`px-panel day-report state-${day.state}`}
        role="dialog"
        aria-modal="true"
        aria-label={`Reporte del día ${day.day + 1}`}
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 26 }}
      >
        <header className="report-head">
          <Sprite name={`cuy-${info.mood}`} size={56} className="bob" />
          <div>
            <h2 className="px-title">
              Día <span className="num">{day.day + 1}</span>
            </h2>
            <span className={`state-badge state-${day.state}`}>{info.label}</span>
          </div>
          <div className="report-progress">
            <span className={`num delta ${day.delta >= 0 ? 'pos' : 'neg'}`}>
              {day.delta >= 0 ? '+' : ''}
              {day.delta} %
            </span>
            <div className="progress-bar" aria-label={`Avance ${day.progress} %`}>
              <motion.div
                className="progress-fill"
                initial={{ width: `${Math.max(0, day.progress - day.delta)}%` }}
                animate={{ width: `${day.progress}%` }}
                transition={{ duration: 0.9, delay: 0.4 }}
              />
            </div>
            <span className="small">
              Avance:{' '}
              <AnimatedNumber
                className="num"
                value={day.progress}
                format={(n) => `${Math.round(n)} %`}
              />
            </span>
          </div>
        </header>

        {ev && day.event && (
          <motion.section
            className={`report-event is-${day.event.outcome}`}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            <strong>
              {day.event.outcome === 'defendido' ? 'Sorpresa resistida' : 'Sorpresa'}: {ev.name}
              {day.event.zone ? ` (zona ${day.event.zone.toUpperCase()})` : ''}
            </strong>
            <p>{ev.text}</p>
            <p className="small lesson">
              <b>Lección:</b> {ev.lesson}
            </p>
            {ev.fiction && (
              <p className="small fiction">
                <b>Ficción:</b> {ev.fiction}
              </p>
            )}
          </motion.section>
        )}

        <section className="report-blocks" aria-label="Tráfico del día">
          <h3>
            Tráfico: {fmtInt(day.served)} de {fmtInt(day.visits)} visitas atendidas (
            {fmtPct(day.servedPct)})
          </h3>
          {day.blocks.map((b, i) => (
            <div key={b.id} className="block-row">
              <span className="block-name">
                {BLOCK_NAME[b.id]} <span className="muted small">({b.hours} h)</span>
              </span>
              <div className="block-bar">
                <div
                  className="block-demand"
                  style={{ width: `${(b.demand / maxDemand) * 100}%` }}
                />
                <motion.div
                  className={`block-served ${b.bottleneck ? 'is-short' : ''}`}
                  initial={{ width: 0 }}
                  animate={{ width: `${(b.served / maxDemand) * 100}%` }}
                  transition={{ duration: 0.6, delay: 0.15 * i }}
                />
              </div>
              <span className="block-nums num">
                {fmtInt(b.served)}/{fmtInt(b.demand)} por hora
              </span>
              <span className="block-metrics small">
                {b.computeUse >= 9.99 ? 'Sin servidor' : `CPU ${fmtPct(b.computeUse)}`} ·{' '}
                {b.dbUse >= 9.99 ? 'Base caída' : `Base ${fmtPct(b.dbUse)}`}
                {b.asgInstances > 0
                  ? ` · ${b.asgInstances} servidor${b.asgInstances > 1 ? 'es' : ''}`
                  : ''}
              </span>
              {b.bottleneck && (
                <span className="tag-short">
                  {b.bottleneck === 'falla' ? failureLabel(day) : BOTTLENECK[b.bottleneck]}
                </span>
              )}
            </div>
          ))}
          <ul className="metric-legend small">
            <li>
              <b>CPU:</b> qué tan ocupados estuvieron tus servidores. <b>Base:</b> qué tan cargada
              estuvo la base de datos.
            </li>
            <li>Más de 100 % significa que no dieron abasto.</li>
          </ul>
        </section>

        <section className="report-bill">
          <h3>Factura del día</h3>
          <table className="bill-table">
            <thead>
              <tr>
                <th scope="col">Concepto</th>
                <th scope="col">Costo</th>
              </tr>
            </thead>
            <tbody>
              {day.costLines.map((l) => (
                <tr key={l.label}>
                  <th scope="row">{l.label}</th>
                  <td className={`num ${l.amount < 0 ? 'pos' : ''}`}>{fmtMoney(l.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bill-total">
                <th scope="row">Total</th>
                <td className="num">{fmtMoney(day.cost)}</td>
              </tr>
              <tr>
                <th scope="row">Presupuesto del cliente</th>
                <td className="num">{fmtMoney(day.budget)}</td>
              </tr>
              <tr className={day.cost > day.budget ? 'neg' : 'pos'}>
                <th scope="row">
                  {day.cost > day.budget ? 'Te pasaste del presupuesto' : 'Debajo del presupuesto'}
                </th>
                <td className="num">{fmtMoney(Math.abs(day.budget - day.cost))}</td>
              </tr>
            </tfoot>
          </table>
        </section>

        {day.notes.length > 0 && (
          <ul className="report-notes">
            {day.notes.map((n) => (
              <li key={n} className={`note-${NOTES[n].tone}`}>
                {NOTES[n].text}
              </li>
            ))}
          </ul>
        )}

        {onReplace && (
          <div className="report-replace">
            <span>Tu servidor con la base de datos quedó dañado.</span>
            <button type="button" className="btn btn-danger" onClick={onReplace}>
              Reemplazar servidor (base nueva, vacía)
            </button>
          </div>
        )}

        <button
          type="button"
          className="btn btn-primary btn-big report-continue"
          onClick={onClose}
          ref={focusOnMount}
        >
          {ended ? 'Ver resultado' : 'Seguir armando'}
        </button>
      </motion.div>
    </div>
  )
}
