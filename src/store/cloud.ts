// Avance en la nube: al iniciar sesión se trae lo guardado (campaña, partida libre en curso y récord)
// y, desde ahí, cada cambio se sube con unos segundos de espera. Si lo del navegador y lo de la nube
// son distintos, se le pregunta al jugador cuál conservar. No se guarda en el navegador.
import { create } from 'zustand'
import { apiEnabled, loadCloudSave, saveCloudSave, type CloudSave } from '../api/client.ts'
import { useGame } from './game.ts'
import { useSession } from './session.ts'

type CloudStatus = 'off' | 'loading' | 'synced' | 'error'

interface CloudStore {
  status: CloudStatus
  /** Lo de la nube, distinto de lo del navegador: espera que el jugador elija. */
  conflict: CloudSave | null
  resolve: (keep: 'cloud' | 'local') => void
}

/** Lo que el navegador tiene ahora. */
export function localSave(): CloudSave {
  const { campaign, free, freeBest } = useGame.getState()
  return { campaign, free, freeBest }
}

const isEmpty = (s: CloudSave) => !s.campaign && !s.free && !s.freeBest

export const useCloud = create<CloudStore>()((set, get) => ({
  status: 'off',
  conflict: null,
  resolve: (keep) => {
    const cloud = get().conflict
    if (!cloud) return
    if (keep === 'cloud') useGame.setState({ ...cloud })
    set({ conflict: null, status: 'synced' })
    void saveCloudSave(localSave())
  },
}))

let saveTimer: ReturnType<typeof setTimeout> | undefined

/** Primera sincronización después de iniciar sesión. */
async function syncOnLogin() {
  useCloud.setState({ status: 'loading' })
  const result = await loadCloudSave()
  const local = localSave()
  if (result.status === 'error') {
    useCloud.setState({ status: 'error' })
    return
  }
  if (result.status === 'none') {
    if (!isEmpty(local)) await saveCloudSave(local)
    useCloud.setState({ status: 'synced' })
    return
  }
  if (isEmpty(local)) {
    useGame.setState({ ...result.save })
    useCloud.setState({ status: 'synced' })
  } else if (JSON.stringify(local) === JSON.stringify(result.save)) {
    useCloud.setState({ status: 'synced' })
  } else {
    useCloud.setState({ conflict: result.save })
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
    if (s.campaign === prev.campaign && s.free === prev.free && s.freeBest === prev.freeBest) return
    if (useCloud.getState().status !== 'synced') return
    clearTimeout(saveTimer)
    saveTimer = setTimeout(() => void saveCloudSave(localSave()), 2500)
  })
}
