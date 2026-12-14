import { useState } from 'react'
import { PRACTICES } from '../../content/practices.ts'
import { TEAM, TEAM_SLOTS } from '../../content/team.ts'
import { BALANCE, BOSSES } from '../../content/world.ts'
import type { RunState } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { useSound } from '../sound.ts'
import { fmtMoney } from '../format.ts'
import { Sprite } from './Sprite.tsx'

export function TopBar({ run }: { run: RunState }) {
  const quit = useGame((s) => s.quit)
  const openCatalog = useGame((s) => s.openCatalog)
  const [confirming, setConfirming] = useState(false)
  const { muted, toggleMuted, musicOn, toggleMusic } = useSound()
  const boss = run.bosses[run.act - 1]
  return (
    <header className="topbar">
      <div className="brand">
        <Sprite name="cuy-normal" size={36} />
        <span>CuyOps</span>
      </div>
      <div className="stat">
        <span className="stat-label">Acto</span>
        <strong className="num">
          {run.act}/3 · {run.contractIndex + 1}/3
        </strong>
      </div>
      {boss && (
        <div className="stat stat-boss" title={BOSSES[boss].rule}>
          <Sprite name={`jefe-${boss}`} size={30} />
          <span>
            <span className="stat-label">Jefe</span>
            <strong>{BOSSES[boss].name}</strong>
          </span>
        </div>
      )}
      <div className="stat" title="Caja de la empresa: aquí entra la ganancia de cada contrato y de aquí sale lo que compras. Si queda en negativo, quiebras.">
        <span className="stat-label">Caja</span>
        <strong className={`num ${run.cash < 0 ? 'neg' : 'gold'}`}>{fmtMoney(run.cash)}</strong>
      </div>
      <div className="stat" title="Contratos fallidos que se perdonan">
        <span className="stat-label">Errores</span>
        <strong className="hearts">
          {Array.from({ length: run.errorBudget }, (_, i) => (
            <span key={i} className="heart" />
          ))}
          {run.errorBudget === 0 && <span className="muted">—</span>}
        </strong>
      </div>
      <div className="team-bar" aria-label="Equipo">
        {Array.from({ length: TEAM_SLOTS }, (_, i) => {
          const id = run.team[i]
          if (!id) return <span key={i} className="team-slot empty" title="Puesto libre del Equipo" />
          const def = TEAM[id]
          const extra = id === 'cuy_produccion' && run.cuyStacks > 0 ? ` (acumulado +${run.cuyStacks.toFixed(2)})` : ''
          return (
            <span key={id} className={`team-slot rarity-${def.rarity}`} title={`${def.name}: ${def.effect}${extra}`}>
              <Sprite name={def.art} fallback="cuy-normal" size={32} />
            </span>
          )
        })}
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
      <div className="topbar-actions">
        <button
          type="button"
          className="btn btn-small btn-topbar-catalog"
          onClick={openCatalog}
          title="Abrir el Manual de Guardia para consultar cartas, especialidades y configuraciones"
        >
          Cartas
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small btn-sound"
          onClick={toggleMuted}
          aria-pressed={!muted}
          title={muted ? 'Activar el sonido' : 'Silenciar'}
        >
          {muted ? '♪ No' : '♪ Sí'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-small btn-sound"
          onClick={toggleMusic}
          aria-pressed={musicOn}
          title={musicOn ? 'Apagar la música' : 'Encender la música'}
        >
          {musicOn ? '♫ Sí' : '♫ No'}
        </button>
        {confirming ? (
          <span className="quit-confirm">
            <button type="button" className="btn btn-danger btn-small" onClick={quit}>
              Abandonar
            </button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirming(false)}>
              Seguir
            </button>
          </span>
        ) : (
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setConfirming(true)}>
            Salir
          </button>
        )}
      </div>
    </header>
  )
}
