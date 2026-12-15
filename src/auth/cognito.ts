// Inicio de sesión con Cognito (managed login): flujo de código de OAuth 2.0 con PKCE, hecho con
// fetch y crypto del navegador, sin dependencias. Sin configuración, el juego sigue como invitado.

const DOMAIN = import.meta.env.VITE_AUTH_DOMAIN ?? ''
const CLIENT_ID = import.meta.env.VITE_AUTH_CLIENT_ID ?? ''

/** Hay cuentas configuradas en este despliegue. */
export const authEnabled = DOMAIN !== '' && CLIENT_ID !== ''

export interface Tokens {
  idToken: string
  accessToken: string
  refreshToken?: string
  /** Momento (ms) en que vencen el token de acceso y el de identidad. */
  expiresAt: number
}

export interface Profile {
  sub: string
  email: string
  nickname: string
}

const PKCE_KEY = 'cuyops-pkce'
const redirectUri = () => `${window.location.origin}/`

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

function randomString(bytes: number): string {
  const values = new Uint8Array(bytes)
  crypto.getRandomValues(values)
  return base64url(values)
}

async function challengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64url(new Uint8Array(digest))
}

/** Lleva al jugador a la pantalla de inicio de sesión de Cognito, en español. */
export async function startLogin(): Promise<void> {
  const verifier = randomString(48)
  const state = randomString(16)
  sessionStorage.setItem(PKCE_KEY, JSON.stringify({ verifier, state }))
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    scope: 'openid email profile',
    state,
    code_challenge: await challengeFor(verifier),
    code_challenge_method: 'S256',
    lang: 'es',
  })
  window.location.assign(`${DOMAIN}/oauth2/authorize?${params}`)
}

/** Al volver de Cognito con ?code=…, cambia el código por los tokens. */
export async function finishLogin(url: URL): Promise<Tokens | null> {
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  if (!code) return null
  const saved = JSON.parse(sessionStorage.getItem(PKCE_KEY) ?? 'null') as {
    verifier: string
    state: string
  } | null
  sessionStorage.removeItem(PKCE_KEY)
  if (!saved || saved.state !== state) return null
  return tokenRequest({
    grant_type: 'authorization_code',
    client_id: CLIENT_ID,
    code,
    redirect_uri: redirectUri(),
    code_verifier: saved.verifier,
  })
}

/** Tokens nuevos a partir del de refresco (el de refresco se conserva). */
export async function refreshTokens(refreshToken: string): Promise<Tokens | null> {
  const tokens = await tokenRequest({
    grant_type: 'refresh_token',
    client_id: CLIENT_ID,
    refresh_token: refreshToken,
  })
  return tokens ? { ...tokens, refreshToken } : null
}

async function tokenRequest(body: Record<string, string>): Promise<Tokens | null> {
  try {
    const res = await fetch(`${DOMAIN}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body),
    })
    if (!res.ok) return null
    const t = (await res.json()) as {
      id_token: string
      access_token: string
      refresh_token?: string
      expires_in: number
    }
    return {
      idToken: t.id_token,
      accessToken: t.access_token,
      ...(t.refresh_token ? { refreshToken: t.refresh_token } : {}),
      expiresAt: Date.now() + t.expires_in * 1000,
    }
  } catch {
    return null
  }
}

/** Datos del jugador que vienen en el token de identidad (no se verifica la firma: solo se muestran). */
export function profileFrom(idToken: string): Profile | null {
  const payload = idToken.split('.')[1]
  if (!payload) return null
  try {
    const json = decodeURIComponent(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
        .split('')
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`)
        .join(''),
    )
    const claims = JSON.parse(json) as { sub: string; email?: string; nickname?: string }
    return { sub: claims.sub, email: claims.email ?? '', nickname: claims.nickname ?? '' }
  } catch {
    return null
  }
}

/** Cierra también la sesión de Cognito (si no, la pantalla de inicio la recordaría). */
export function logoutUrl(): string {
  return `${DOMAIN}/logout?${new URLSearchParams({ client_id: CLIENT_ID, logout_uri: redirectUri() })}`
}
