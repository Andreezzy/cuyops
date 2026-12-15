import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { getLeaderboard, type CloudSave, type LeaderboardRow } from '../../api/client.ts'
import { LEVELS } from '../../content/levels.ts'
import { localSave, useCloud } from '../../store/cloud.ts'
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

function summary(save: CloudSave): string[] {
  const c = save.campaign
  const run = save.free?.free
  const stars = c ? Object.values(c.stars).reduce((s, n) => s + n, 0) : 0
  return [
    c
      ? `Campaña: ${Object.keys(c.stars).length} de ${LEVELS.length} clientes · ${stars} ★ · ${fmtMoney(c.money)}`
      : 'Campaña: sin empezar',
    run && !run.over
      ? `Modo libre: cliente ${run.completed + 1} · ${fmtInt(run.score)} puntos`
      : 'Modo libre: sin partida en curso',
    save.freeBest ? `Récord: ${fmtInt(save.freeBest.score)} puntos` : 'Récord: sin récord',
  ]
}

/** Lo de la nube y lo del navegador son distintos: el jugador elige qué conservar. */
export function CloudConflictDialog() {
  const cloud = useCloud((s) => s.conflict)
  const resolve = useCloud((s) => s.resolve)
  // Se vuelve a leer al cambiar el juego, para mostrar lo del navegador al día.
  useGame((s) => s.campaign)
  if (!cloud) return null
  const local = localSave()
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
          Tienes dos avances distintos
        </h2>
        <p>
          Lo guardado en tu cuenta no es igual a lo de este navegador. Elige cuál seguir: el otro se
          reemplaza.
        </p>
        <div className="cloud-choices">
          {(
            [
              ['cloud', 'En tu cuenta', cloud, true],
              ['local', 'En este navegador', local, false],
            ] as const
          ).map(([key, title, save, primary]) => (
            <article key={key} className={`mode-card ${primary ? 'is-primary' : ''}`}>
              <h3 className="mode-title">{title}</h3>
              {summary(save).map((line) => (
                <p key={line} className="mode-desc">
                  {line}
                </p>
              ))}
              <div className="mode-actions">
                <button
                  type="button"
                  className="mode-cta"
                  onClick={() => resolve(key)}
                  {...(primary ? { ref: focusOnMount } : {})}
                >
                  Seguir con este
                </button>
              </div>
            </article>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
