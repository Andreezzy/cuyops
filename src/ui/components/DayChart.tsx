import { motion } from 'motion/react'
import { INCIDENTS } from '../../content/incidents.ts'
import { BALANCE, EVENTS } from '../../content/world.ts'
import { incidentRevealed, visibleUntil } from '../../engine/run.ts'
import type { DayEvent, RunState } from '../../engine/types.ts'
import { fmtK, fmtMoney } from '../format.ts'

const EVENT_TAG: Record<DayEvent, string> = { campana: '×3', viral: '×5', feriado: '÷3' }

/** Pronóstico de demanda y resultados día por día. */
export function DayChart({ run }: { run: RunState }) {
  const { contract, round } = run
  const revealedUntil = visibleUntil(run)
  const max = Math.max(...contract.demand, 1)

  return (
    <div className="daychart" role="table" aria-label="Demanda por día">
      {contract.demand.map((demand, day) => {
        const result = round.days[day]
        const revealed = day < revealedUntil || result !== undefined
        const revealedEvent = day < revealedUntil || round.days[day] !== undefined
        const rawEvent = contract.events[day]
        const event = revealedEvent ? rawEvent : null
        // El evento sorpresa: se ve antes solo con su detector; después, con su resultado.
        const incidentId = contract.incidents[day]
        const warned = !result && incidentId && incidentRevealed(run, day) ? INCIDENTS[incidentId] : null
        const past = result?.incidentId ? INCIDENTS[result.incidentId] : null
        const bossDay =
          (contract.boss === 'black_friday' && (day === 3 || day === 4)) ||
          (contract.boss === 'falla_az' && day === 2) ||
          (contract.boss === 'region_caida' && day === 3)
        const isNext = !result && day === round.deployIndex * BALANCE.daysPerDeploy
        const demandH = (demand / max) * 100
        const servedH = result ? (Math.min(result.served, demand) / max) * 100 : 0
        return (
          <div key={day} className={`daycol ${isNext ? 'is-next' : ''}`} role="row">
            <div className="daycol-top">
              {event && (
                <span className="tag-event" title={EVENTS[event].name}>
                  {EVENT_TAG[event]}
                </span>
              )}
              {warned && (
                <span
                  className="tag-event tag-threat"
                  title={`${warned.detector === 'guardduty' ? 'GuardDuty' : 'CloudWatch'} avisa: ${warned.name}`}
                >
                  ⚠
                </span>
              )}
              {past && result && (
                <span
                  className={`tag-event ${result.incidentOutcome === 'golpe' ? 'tag-threat' : 'tag-safe'}`}
                  title={`${past.name}: ${result.incidentOutcome === 'golpe' ? 'te golpeó' : result.incidentOutcome === 'defendido' ? 'defendido' : 'no te afectó'}`}
                >
                  {result.incidentOutcome === 'golpe' ? '⚠' : '✓'}
                </span>
              )}
              {bossDay && (
                <span className="tag-boss" title="Día del incidente">
                  !
                </span>
              )}
            </div>
            <div className="daycol-bars">
              <motion.div
                className={`bar-demand ${revealed ? '' : 'is-hidden'}`}
                initial={{ height: 0 }}
                animate={{ height: `${revealed ? demandH : 45}%` }}
              />
              {result && (
                <motion.div
                  className={`bar-served ${result.collapsed ? 'is-collapsed' : ''}`}
                  initial={{ height: 0 }}
                  animate={{ height: `${servedH}%` }}
                  transition={{ duration: 0.6 }}
                />
              )}
            </div>
            <div className="daycol-label">D{day + 1}</div>
            <div className="daycol-value num">{revealed ? fmtK(demand) : '?'}</div>
            {result && (
              <div className={`daycol-profit num ${result.profit < 0 ? 'neg' : 'pos'}`}>
                {fmtMoney(result.profit)}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
