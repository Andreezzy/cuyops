// Sesión del jugador con Cognito. Se guarda en el navegador; sin cuenta se juega igual.
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  authEnabled,
  finishLogin,
  logoutUrl,
  profileFrom,
  refreshTokens,
  startLogin,
  type Profile,
  type Tokens,
} from '../auth/cognito.ts'

interface SessionStore {
  tokens: Tokens | null
  profile: Profile | null
  login: () => void
  logout: () => void
  /** Al cargar la página: si se vuelve de Cognito con un código, termina el inicio de sesión. */
  completeFromUrl: () => Promise<void>
  /**
   * Token de identidad vigente para la API (lo renueva si venció), o null si no hay sesión. Se usa
   * el de identidad porque trae el alias, que va a la tabla de líderes.
   */
  idToken: () => Promise<string | null>
}

export const useSession = create<SessionStore>()(
  persist(
    (set, get) => ({
      tokens: null,
      profile: null,
      login: () => {
        if (authEnabled) void startLogin()
      },
      logout: () => {
        set({ tokens: null, profile: null })
        if (authEnabled) window.location.assign(logoutUrl())
      },
      completeFromUrl: async () => {
        if (!authEnabled) return
        const url = new URL(window.location.href)
        if (!url.searchParams.has('code') && !url.searchParams.has('error')) return
        const tokens = await finishLogin(url)
        // Limpia ?code=… de la barra de direcciones.
        window.history.replaceState(null, '', url.pathname)
        if (tokens) set({ tokens, profile: profileFrom(tokens.idToken) })
      },
      idToken: async () => {
        const { tokens } = get()
        if (!tokens) return null
        if (Date.now() < tokens.expiresAt - 60_000) return tokens.idToken
        const fresh = tokens.refreshToken ? await refreshTokens(tokens.refreshToken) : null
        if (!fresh) {
          set({ tokens: null, profile: null })
          return null
        }
        set({ tokens: fresh, profile: profileFrom(fresh.idToken) })
        return fresh.idToken
      },
    }),
    { name: 'cuyops-sesion', partialize: (s) => ({ tokens: s.tokens, profile: s.profile }) },
  ),
)
