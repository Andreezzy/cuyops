// Cliente de la API del juego (HTTP API + Lambdas). Sin VITE_API_URL, o sin conexión, el juego
// funciona igual: la tabla de líderes y la campaña en la nube simplemente no aparecen.
import type { CampaignState, FreeAction } from '../engine/types.ts'
import { useSession } from '../store/session.ts'

const API = import.meta.env.VITE_API_URL ?? ''

/** Hay API configurada en este despliegue. */
export const apiEnabled = API !== ''

export interface LeaderboardRow {
  rank: number
  nickname: string
  score: number
  clients: number
}

export type SaveRunResult =
  | { saved: true; score: number; rank: number }
  | { saved: false; reason: 'sin-puntos' | 'no-supera'; best?: number; rank?: number }

async function call<T>(path: string, init: RequestInit = {}, auth = true): Promise<T | null> {
  if (!apiEnabled) return null
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (auth) {
    const token = await useSession.getState().idToken()
    if (!token) return null
    headers.authorization = `Bearer ${token}`
  }
  try {
    const res = await fetch(`${API}${path}`, { ...init, headers })
    if (!res.ok) return null
    return (await res.json()) as T
  } catch {
    return null
  }
}

export async function getLeaderboard(): Promise<LeaderboardRow[] | null> {
  const data = await call<{ rows: LeaderboardRow[] }>('/leaderboard', {}, false)
  return data?.rows ?? null
}

/** Envía la partida terminada; el servidor la vuelve a jugar antes de guardarla. */
export function saveRun(seed: string, actions: FreeAction[], score: number) {
  return call<SaveRunResult>('/runs', {
    method: 'POST',
    body: JSON.stringify({ seed, actions, score }),
  })
}

/**
 * Campaña guardada en la nube. Distingue «no hay» de «falló»: si falla no se debe subir la del
 * navegador, porque podría pisar una campaña más avanzada.
 */
export async function loadCloudCampaign(): Promise<
  { status: 'ok'; campaign: CampaignState } | { status: 'none' } | { status: 'error' }
> {
  const token = await useSession.getState().idToken()
  if (!apiEnabled || !token) return { status: 'error' }
  try {
    const res = await fetch(`${API}/progress`, { headers: { authorization: `Bearer ${token}` } })
    if (res.status === 404) return { status: 'none' }
    if (!res.ok) return { status: 'error' }
    const data = (await res.json()) as { campaign: CampaignState }
    return { status: 'ok', campaign: data.campaign }
  } catch {
    return { status: 'error' }
  }
}

export async function saveCloudCampaign(campaign: CampaignState): Promise<boolean> {
  const data = await call<{ saved: boolean }>('/progress', {
    method: 'PUT',
    body: JSON.stringify({ campaign }),
  })
  return data?.saved ?? false
}
