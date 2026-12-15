// Campaña en la nube: al iniciar sesión se trae la guardada y, desde ahí, cada cambio de la campaña
// se sube con unos segundos de espera. Si la del navegador y la de la nube son distintas, se le
// pregunta al jugador cuál conservar. No se guarda en el navegador (es estado de la sesión).
import { create } from 'zustand'
import { apiEnabled, loadCloudCampaign, saveCloudCampaign } from '../api/client.ts'
import type { CampaignState } from '../engine/types.ts'
import { useGame } from './game.ts'
import { useSession } from './session.ts'

type CloudStatus = 'off' | 'loading' | 'synced' | 'error'

interface CloudStore {
  status: CloudStatus
  /** Campaña de la nube distinta de la del navegador: espera que el jugador elija. */
  conflict: CampaignState | null
  resolve: (keep: 'cloud' | 'local') => void
}

export const useCloud = create<CloudStore>()((set, get) => ({
  status: 'off',
  conflict: null,
  resolve: (keep) => {
    const cloud = get().conflict
    if (!cloud) return
    if (keep === 'cloud') useGame.setState({ campaign: cloud })
    set({ conflict: null, status: 'synced' })
    const local = useGame.getState().campaign
    if (local) void saveCloudCampaign(local)
  },
}))

let saveTimer: ReturnType<typeof setTimeout> | undefined

/** Primera sincronización después de iniciar sesión. */
async function syncOnLogin() {
  useCloud.setState({ status: 'loading' })
  const result = await loadCloudCampaign()
  const local = useGame.getState().campaign
  if (result.status === 'error') {
    useCloud.setState({ status: 'error' })
    return
  }
  if (result.status === 'none') {
    if (local) await saveCloudCampaign(local)
    useCloud.setState({ status: 'synced' })
    return
  }
  if (!local) {
    useGame.setState({ campaign: result.campaign })
    useCloud.setState({ status: 'synced' })
  } else if (JSON.stringify(local) === JSON.stringify(result.campaign)) {
    useCloud.setState({ status: 'synced' })
  } else {
    useCloud.setState({ conflict: result.campaign })
  }
}

/** Conecta la sincronización: se llama una vez al cargar la aplicación. */
export function startCloudSync() {
  if (!apiEnabled) return
  if (useSession.getState().profile) void syncOnLogin()
  useSession.subscribe((s, prev) => {
    if (s.profile && !prev.profile) void syncOnLogin()
    if (!s.profile && prev.profile) useCloud.setState({ status: 'off', conflict: null })
  })
  useGame.subscribe((s, prev) => {
    if (s.campaign === prev.campaign || !s.campaign) return
    if (useCloud.getState().status !== 'synced') return
    clearTimeout(saveTimer)
    const campaign = s.campaign
    saveTimer = setTimeout(() => void saveCloudCampaign(campaign), 2500)
  })
}
