import { useState } from 'react'
import { authEnabled } from '../../auth/cognito.ts'
import { useSession } from '../../store/session.ts'

/** «Iniciar sesión», o el alias del jugador con un menú para cerrar sesión. Sin Cognito, nada. */
export function AccountButton() {
  const profile = useSession((s) => s.profile)
  const login = useSession((s) => s.login)
  const logout = useSession((s) => s.logout)
  const [open, setOpen] = useState(false)
  if (!authEnabled) return null

  if (!profile)
    return (
      <button type="button" className="btn btn-mini btn-account" onClick={login}>
        Iniciar sesión
      </button>
    )

  return (
    <div
      className="account-menu"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        className="btn btn-mini btn-account is-signed-in"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        title={profile.email}
      >
        {profile.nickname || profile.email} ▾
      </button>
      {open && (
        <div className="account-dropdown" role="menu">
          <button type="button" role="menuitem" className="btn btn-mini btn-ghost" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
      )}
    </div>
  )
}
