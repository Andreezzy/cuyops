import { useState } from 'react'
import { PRACTICES } from '../../content/practices.ts'
import { BALANCE, BOSSES } from '../../content/world.ts'
import type { RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { fmtMoney } from '../format.ts'

export function TopBar({ run }: { run: RunState }) {
  const quit = useGame((s) => s.quit)
  const [confirming, setConfirming] = useState(false)
  const boss = run.bosses[run.act - 1]
  return (
    <header className="topbar">
      <div className="brand">Arquitecto de Guardia</div>
      <div className="stat">
        <span className="stat-label">Acto</span>
        <strong>
          {run.act}/3 · contrato {run.contractIndex + 1}/3
        </strong>
      </div>
      {boss && (
        <div className="stat boss-forecast" title={BOSSES[boss].rule}>
          <span className="stat-label">Incidente del acto</span>
          <strong>
            {BOSSES[boss].emoji} {BOSSES[boss].name}
          </strong>
        </div>
      )}
      <div className="stat">
        <span className="stat-label">Ganancia total</span>
        <strong className={run.totalProfit < 0 ? 'neg' : 'pos'}>{fmtMoney(run.totalProfit)}</strong>
      </div>
      <div className="stat">
        <span className="stat-label">Créditos</span>
        <strong className="credits">₵{run.credits}</strong>
      </div>
      <div className="stat" title="Contratos fallidos que se perdonan">
        <span className="stat-label">Presupuesto de errores</span>
        <strong>{'❤️'.repeat(run.errorBudget) || '—'}</strong>
      </div>
      <div className="practices-bar" aria-label="Buenas prácticas">
        {Array.from({ length: BALANCE.maxPractices }, (_, i) => {
          const id = run.practices[i]
          if (!id) return <span key={i} className="practice-slot empty" />
          const def = PRACTICES[id]
          return (
            <span key={id} className="practice-slot" title={`${def.name}: ${def.effect}`}>
              <span className="practice-kind">{def.kind}</span> {def.name}
            </span>
          )
        })}
      </div>
      {confirming ? (
        <span className="quit-confirm">
          <button type="button" className="btn btn-danger" onClick={quit}>
            Abandonar partida
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
            Seguir
          </button>
        </span>
      ) : (
        <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
          Salir
        </button>
      )}
    </header>
  )
}
