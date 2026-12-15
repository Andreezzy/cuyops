import { authEnabled } from '../../auth/cognito.ts'
import { useCloud } from '../../store/cloud.ts'
import { useSession } from '../../store/session.ts'
import { Sprite } from './Sprite.tsx'

/**
 * Con quién se juega: «Invitado» con un botón para iniciar sesión, o el alias con uno para salir.
 * En la portada lleva debajo qué implica (dónde queda el avance); en la barra de arriba es
 * compacta. Sin Cognito configurado no se muestra.
 */
export function AccountBadge({ compact = false }: { compact?: boolean }) {
  const profile = useSession((s) => s.profile)
  const login = useSession((s) => s.login)
  const logout = useSession((s) => s.logout)
  const cloud = useCloud((s) => s.status)
  if (!authEnabled) return null

  const name = profile ? profile.nickname || profile.email : 'Invitado'
  const size = compact ? 'btn-mini' : 'btn-small'
  return (
    <div
      className={`account-badge ${compact ? 'is-compact' : ''} ${profile ? 'is-signed-in' : ''}`}
    >
      <Sprite name="cuy-casco" size={compact ? 22 : 30} />
      <span className="account-who">
        <span className="account-name" title={profile?.email}>
          {name}
        </span>
        {!compact && (
          <span className="account-note">
            {!profile
              ? 'Tu avance queda solo en este navegador'
              : cloud === 'synced'
                ? 'Campaña guardada en la nube'
                : cloud === 'loading'
                  ? 'Sincronizando…'
                  : cloud === 'error'
                    ? 'Sin conexión con la nube'
                    : 'Sesión iniciada'}
          </span>
        )}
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
