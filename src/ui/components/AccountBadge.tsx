import { authEnabled } from '../../auth/cognito.ts'
import { useSession } from '../../store/session.ts'
import { Sprite } from './Sprite.tsx'

/**
 * Con quién se juega: «Invitado» con un botón para iniciar sesión, o el alias del jugador con un
 * botón para salir. Grande en la portada y compacto en la barra de arriba. Sin Cognito, nada.
 */
export function AccountBadge({ compact = false }: { compact?: boolean }) {
  const profile = useSession((s) => s.profile)
  const login = useSession((s) => s.login)
  const logout = useSession((s) => s.logout)
  if (!authEnabled) return null

  const name = profile ? profile.nickname || profile.email : 'Invitado'
  const size = compact ? 'btn-mini' : ''
  return (
    <div
      className={`account-badge ${compact ? 'is-compact' : ''} ${profile ? 'is-signed-in' : ''}`}
    >
      <Sprite name="cuy-casco" size={compact ? 22 : 40} />
      <span className="account-who">
        {!compact && (
          <span className="stat-label">{profile ? 'Sesión iniciada' : 'Juegas como'}</span>
        )}
        <span className="account-name" title={profile?.email}>
          {name}
        </span>
      </span>
      {profile ? (
        <button type="button" className={`btn ${size} btn-ghost`} onClick={logout}>
          {compact ? 'Salir' : 'Cerrar sesión'}
        </button>
      ) : (
        <button type="button" className={`btn ${size} btn-signin`} onClick={login}>
          Iniciar sesión
        </button>
      )}
    </div>
  )
}
