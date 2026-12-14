import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as engine from '../engine/campaign.ts'
import type { CampaignState, DayResult, TechId } from '../engine/types.ts'

interface GameStore {
  campaign: CampaignState | null
  /** La portada está a la vista (la campaña sigue guardada). */
  onTitle: boolean
  /** Último día simulado que muestra el reporte. */
  report: DayResult | null
  /** El encargo del cliente está abierto (al empezar un nivel). */
  briefOpen: boolean
  /** Se ve el mapa aunque haya un nivel en curso (se retoma desde su carta). */
  onMap: boolean
  /** Pantalla de fin de campaña abierta. */
  endOpen: boolean
  openEnd: () => void
  closeEnd: () => void
  newGame: (seed: string) => void
  resume: () => void
  toTitle: () => void
  startLevel: (id: number) => void
  closeBrief: () => void
  openBrief: () => void
  buy: (tech: TechId) => void
  place: (spec: engine.NodeSpec) => void
  update: (uid: string, spec: engine.NodeSpec) => void
  remove: (uid: string) => void
  /** Reemplaza un servidor dañado por uno nuevo (la base vuelve vacía). */
  replace: (uid: string) => void
  runDay: () => void
  closeReport: () => void
  retry: () => void
  leave: () => void
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      const update = (fn: (c: CampaignState) => CampaignState) => {
        const c = get().campaign
        if (c) set({ campaign: fn(c) })
      }
      return {
        campaign: null,
        onTitle: true,
        report: null,
        briefOpen: false,
        onMap: false,
        endOpen: false,
        openEnd: () => set({ endOpen: true }),
        closeEnd: () => set({ endOpen: false }),
        newGame: (seed) =>
          set({
            campaign: engine.newCampaign(seed),
            onTitle: false,
            report: null,
            briefOpen: false,
            onMap: false,
            endOpen: false,
          }),
        resume: () => set({ onTitle: false }),
        toTitle: () => set({ onTitle: true, report: null }),
        startLevel: (id) => {
          const play = get().campaign?.play
          // Volver a un nivel en curso lo retoma tal como quedó (no se vuelve a sortear la sorpresa).
          if (play && play.levelId === id && play.status === 'jugando') {
            set({ onMap: false, report: null })
            return
          }
          update((c) => engine.startLevel(c, id))
          set({ briefOpen: true, report: null, onMap: false })
        },
        closeBrief: () => set({ briefOpen: false }),
        openBrief: () => set({ briefOpen: true }),
        buy: (tech) => update((c) => engine.buy(c, tech)),
        place: (spec) => update((c) => engine.placeNode(c, spec)),
        update: (uid, spec) => update((c) => engine.updateNode(c, uid, spec)),
        remove: (uid) => update((c) => engine.removeNode(c, uid)),
        replace: (uid) => update((c) => engine.replaceNode(c, uid)),
        runDay: () => {
          const c = get().campaign
          if (!c?.play || c.play.status !== 'jugando') return
          const next = engine.runDay(c)
          set({ campaign: next, report: next.play?.days.at(-1) ?? null })
        },
        closeReport: () => set({ report: null }),
        retry: () => {
          update(engine.retryLevel)
          set({ report: null, briefOpen: true })
        },
        leave: () => {
          const play = get().campaign?.play
          if (play && play.status === 'jugando')
            set({ onMap: true, report: null, briefOpen: false })
          else {
            update(engine.leaveLevel)
            set({ report: null, briefOpen: false, onMap: false })
          }
        },
      }
    },
    {
      name: 'cuyops',
      // v11: tamaños de EC2 y RDS (small, large, xlarge) en vez de clases t, m y c. Las partidas
      // anteriores no se migran.
      version: 11,
      migrate: (persisted, version) => {
        if (version < 11) return { campaign: null }
        return persisted as { campaign: CampaignState | null }
      },
      partialize: (state) => ({ campaign: state.campaign }),
    },
  ),
)
