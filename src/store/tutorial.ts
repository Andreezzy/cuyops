import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TipId } from '../content/tutorial.ts'

interface TutorialStore {
  /** Mostrar consejos la primera vez que aparece cada concepto. */
  enabled: boolean
  seen: TipId[]
  markSeen: (id: TipId) => void
  /** Vuelve a mostrar todos los consejos (botón «Tutorial»). */
  reset: () => void
  setEnabled: (enabled: boolean) => void
}

export const useTutorial = create<TutorialStore>()(
  persist(
    (set) => ({
      enabled: true,
      seen: [],
      markSeen: (id) => set((s) => (s.seen.includes(id) ? s : { seen: [...s.seen, id] })),
      reset: () => set({ enabled: true, seen: [] }),
      setEnabled: (enabled) => set({ enabled }),
    }),
    { name: 'cuyops-tutorial', version: 1 },
  ),
)
