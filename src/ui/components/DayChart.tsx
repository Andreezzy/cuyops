import { motion } from 'motion/react'
import { BALANCE, EVENTS } from '../../content/world.ts'
import { TOTAL_DAYS } from '../../engine/run.ts'
import type { RunState } from '../../engine/types.ts'
import { fmtK, fmtMoney } from '../format.ts'

/** Pronóstico de demanda y resultados día por día. */
export function DayChart({ run }: { run: RunState }) {
  const { contract, round } = run
  const revealedUntil = run.practices.includes('pruebas_carga')
    ? TOTAL_DAYS
    : Math.min(TOTAL_DAYS, (round.deployIndex + 1) * BALANCE.daysPerDeploy)
  const max = Math.max(...contract.demand, 1)

  return (
    <div className="daychart" role="table" aria-label="Demanda por día">
      {contract.demand.map((demand, day) => {
        const result = round.days[day]
        const revealed = day < revealedUntil || result !== undefined
        const event = contract.events[day]
        const bossDay =
          (contract.boss === 'black_friday' && (day === 3 || day === 4)) ||
          (contract.boss === 'falla_az' && day === 2) ||
          (contract.boss === 'region_caida' && day === 3)
        const isNext = day === round.deployIndex * BALANCE.daysPerDeploy
        const demandH = (demand / max) * 100
        const servedH = result ? (Math.min(result.served, demand) / max) * 100 : 0
        return (
          <div key={day} className={`daycol ${isNext ? 'is-next' : ''}`} role="row">
            <div className="daycol-top">
              {event && (
                <span title={EVENTS[event].name}>{EVENTS[event].emoji}</span>
              )}
              {bossDay && <span title="Día del incidente">💥</span>}
            </div>
            <div className="daycol-bars">
              <motion.div
                className={`bar-demand ${revealed ? '' : 'is-hidden'}`}
                initial={{ height: 0 }}
                animate={{ height: `${revealed ? demandH : Math.min(demandH, 60) * 0.6 + 20}%` }}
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
            <div className="daycol-label">Día {day + 1}</div>
            <div className="daycol-value">{revealed ? fmtK(demand) : '?'}</div>
            {result && (
              <div className={`daycol-profit ${result.profit < 0 ? 'neg' : 'pos'}`}>
                {fmtMoney(result.profit)}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
