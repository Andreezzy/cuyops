import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { getLeaderboard, type LeaderboardRow } from '../../api/client.ts'
import { LEVELS } from '../../content/levels.ts'
import type { CampaignState } from '../../engine/types.ts'
import { useCloud } from '../../store/cloud.ts'
import { useGame } from '../../store/game.ts'
import { useSession } from '../../store/session.ts'
import { focusOnMount } from '../focus.ts'
import { fmtInt, fmtMoney } from '../format.ts'

/** Tabla de líderes del modo libre: los 20 mejores puntajes (un puesto por jugador). */
export function LeaderboardDialog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<LeaderboardRow[] | null | 'error'>(null)
  const me = useSession((s) => s.profile?.nickname)
  useEffect(() => {
    let alive = true
    void getLeaderboard().then((r) => alive && setRows(r ?? 'error'))
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <motion.div
        className="px-panel leaderboard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="leaderboard-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 id="leaderboard-title" className="px-title">
          Tabla de líderes
        </h2>
        <p className="small muted">
          Modo libre: cada jugador aparece con su mejor partida. El servidor vuelve a jugar cada
          partida antes de guardarla.
        </p>
        {rows === null ? (
          <p className="muted">Cargando…</p>
        ) : rows === 'error' ? (
          <p className="neg">No se pudo cargar la tabla. Revisa tu conexión.</p>
        ) : rows.length === 0 ? (
          <p className="muted">Todavía no hay partidas. La primera puede ser la tuya.</p>
        ) : (
          <table className="bill-table leaderboard-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Jugador</th>
                <th scope="col">Clientes</th>
                <th scope="col">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.rank} className={r.nickname === me ? 'is-me' : ''}>
                  <td className="num">{r.rank}</td>
                  <th scope="row">{r.nickname}</th>
                  <td className="num">{r.clients}</td>
                  <td className="num gold">{fmtInt(r.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <button type="button" className="btn" onClick={onClose} ref={focusOnMount}>
          Cerrar
        </button>
      </motion.div>
    </div>
  )
}

function summary(c: CampaignState) {
  const stars = Object.values(c.stars).reduce((s, n) => s + n, 0)
  return `${Object.keys(c.stars).length} de ${LEVELS.length} clientes · ${stars} ★ · ${fmtMoney(c.money)}`
}

/** La campaña de la nube y la del navegador son distintas: el jugador elige cuál conservar. */
export function CloudConflictDialog() {
  const cloud = useCloud((s) => s.conflict)
  const resolve = useCloud((s) => s.resolve)
  const local = useGame((s) => s.campaign)
  if (!cloud || !local) return null
  return (
    <div className="overlay" role="presentation">
      <motion.div
        className="px-panel cloud-conflict"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cloud-conflict-title"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 id="cloud-conflict-title" className="px-title">
          Tienes dos campañas
        </h2>
        <p>
          La campaña guardada en tu cuenta no es igual a la de este navegador. Elige cuál seguir: la
          otra se reemplaza.
        </p>
        <div className="cloud-choices">
          <button
            type="button"
            className="mode-card is-primary"
            onClick={() => resolve('cloud')}
            ref={focusOnMount}
          >
            <span className="mode-title">En tu cuenta</span>
            <span className="mode-desc">{summary(cloud)}</span>
          </button>
          <button type="button" className="mode-card" onClick={() => resolve('local')}>
            <span className="mode-title">En este navegador</span>
            <span className="mode-desc">{summary(local)}</span>
          </button>
        </div>
      </motion.div>
    </div>
  )
}
