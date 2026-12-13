import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { DOMAINS, INCIDENTS } from '../../content/incidents.ts'
import { BALANCE, COMBOS, NOTES } from '../../content/world.ts'
import type { DayResult, NoteCode, RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { AnimatedNumber } from './AnimatedNumber.tsx'
import { Cuy, type CuyMood } from './Sprite.tsx'
import { PacketFlow } from './PacketFlow.tsx'
import { fmtK, fmtMoney, fmtMult } from '../format.ts'
import { play } from '../sound.ts'

const BAD: NoteCode[] = [
  'falta_capa',
  'sin_bd',
  'sin_s3',
  'colapso',
  'cuello_computo',
  'cuello_datos',
  'cola_perdida',
  'az_caida',
  'region_caida',
  'bots',
  'jefe_savings',
  'jefe_ceo',
  'jefe_reves',
  'sin_costos',
  'ocioso',
  'requisito',
]

const AUTO_ADVANCE_MS = 2600

function moodOf(day: DayResult): CuyMood {
  if (day.collapsed || day.profit < 0) return 'panico'
  if (day.incident) return 'casco'
  if (day.notes.includes('ocioso')) return 'dormido'
  return 'feliz'
}

export function SimOverlay({ days, run }: { days: DayResult[]; run: RunState }) {
  const dismiss = useGame((s) => s.dismissSim)
  const [index, setIndex] = useState(0)
  const day = days[index]
  const last = index >= days.length - 1

  useEffect(() => {
    if (last) return
    const t = setTimeout(() => setIndex((i) => i + 1), AUTO_ADVANCE_MS)
    return () => clearTimeout(t)
  }, [index, last])

  if (!day) return null
  return <SimDay day={day} last={last} run={run} setIndex={setIndex} dismiss={dismiss} />
}

/** Un día de la simulación; suena según cómo le fue a la arquitectura. */
function SimDay({
  day,
  last,
  run,
  setIndex,
  dismiss,
}: {
  day: DayResult
  last: boolean
  run: RunState
  setIndex: (fn: (i: number) => number) => void
  dismiss: () => void
}) {
  useEffect(() => {
    if (day.collapsed) play('collapse')
    else if (day.incidentOutcome === 'golpe') play('alarm')
    else if (day.incidentOutcome === 'defendido') play('shield')
    else play(day.profit < 0 ? 'loss' : 'coin')
  }, [day])
  const closing = run.phase !== 'contrato'

  return (
    <motion.div
      className="overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Simulación del día ${day.day + 1}`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={day.day}
          className={`sim-card ${day.collapsed ? 'is-collapsed' : ''}`}
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={day.collapsed ? { scale: 1, opacity: 1, y: 0, x: [0, -10, 10, -6, 6, 0] } : { scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: -20 }}
          transition={{ duration: 0.35 }}
        >
          <div className="sim-head">
            <Cuy mood={moodOf(day)} size={84} />
            <div>
              <h2 className="px-title">Día {day.day + 1}</h2>
              {day.collapsed && <span className="sim-alert">503 · COLAPSO</span>}
              {day.incident && !day.collapsed && <span className="sim-alert">INCIDENTE</span>}
              {day.escalated && <span className="sla-badge inline">SLA escalado</span>}
            </div>
          </div>
          {day.incidentId && <IncidentBanner day={day} />}
          <PacketFlow day={day} />
          <div className="sim-grid">
            <Stat label="Demanda" value={day.demand} format={fmtK} />
            <Stat label="Atendidas" value={day.served} format={fmtK} good />
            <Stat label="Perdidas" value={day.lost} format={fmtK} bad={day.lost > 0.5} />
            {day.queuedOut > 0 && <Stat label="En cola" value={day.queuedOut} format={fmtK} />}
            <Stat label="Satisfacción" value={day.satisfaction} format={fmtMult} />
            <Stat label="Ingreso" value={day.revenue} format={fmtMoney} good />
            <Stat label="Costo" value={-day.cost} format={fmtMoney} bad />
            {day.penalty > 0 && <Stat label="Multa SLA" value={-day.penalty} format={fmtMoney} bad />}
          </div>
          <div className={`sim-profit ${day.profit < 0 ? 'neg' : 'pos'}`}>
            <span>Ganancia del día</span>
            <AnimatedNumber value={day.profit} format={fmtMoney} duration={1.1} />
          </div>
          {day.combos.length > 0 && (
            <div className="chips">
              {day.combos.map((c) => (
                <motion.span
                  key={c}
                  className="chip chip-combo"
                  initial={{ scale: 0, rotate: -8 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', delay: 0.4 }}
                >
                  {COMBOS[c].name} +{String(BALANCE.comboBonus).replace('.', ',')}
                </motion.span>
              ))}
            </div>
          )}
          <ul className="sim-notes">
            {day.notes.map((code) => (
              <li key={code} className={BAD.includes(code) ? 'bad' : 'good'}>
                <strong>{NOTES[code].title}.</strong> {NOTES[code].text}
              </li>
            ))}
          </ul>
          <div className="sim-actions">
            {!last ? (
              <button type="button" className="btn" onClick={() => setIndex((i) => i + 1)}>
                Siguiente día
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={dismiss} autoFocus>
                {closing ? 'Ver revisión del contrato' : 'Seguir construyendo'}
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </motion.div>
  )
}

function IncidentBanner({ day }: { day: DayResult }) {
  if (!day.incidentId) return null
  const def = INCIDENTS[day.incidentId]
  const outcome = day.incidentOutcome
  const verdict =
    outcome === 'defendido'
      ? `Defendido · ${def.defense}`
      : outcome === 'golpe'
        ? `${def.hit} Te habría salvado: ${def.defense}.`
        : 'No te afectó: no usas lo que atacó.'
  return (
    <motion.div
      className={`incident-banner is-${outcome ?? 'no_aplica'}`}
      initial={{ scale: 0.6, opacity: 0, rotate: -3 }}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={{ type: 'spring', stiffness: 380, damping: 16, delay: 0.2 }}
    >
      <div className="incident-head">
        <strong>{outcome === 'golpe' ? '⚠' : outcome === 'defendido' ? '🛡' : '·'} {def.name}</strong>
        {def.ficcion && <span className="tag-ficcion">Ficción</span>}
        <span className="incident-domain">{DOMAINS[def.domain]}</span>
      </div>
      <span className="small">{def.what}</span>
      <span className={`small ${outcome === 'golpe' ? 'neg' : outcome === 'defendido' ? 'pos' : 'muted'}`}>{verdict}</span>
      {day.incidentFine > 0 && <span className="small neg">Multa del evento: {fmtMoney(-day.incidentFine)}</span>}
    </motion.div>
  )
}

function Stat(props: {
  label: string
  value: number
  format: (n: number) => string
  good?: boolean
  bad?: boolean
}) {
  return (
    <div className={`sim-stat ${props.bad ? 'bad' : props.good ? 'good' : ''}`}>
      <span>{props.label}</span>
      <AnimatedNumber value={props.value} format={props.format} />
    </div>
  )
}
