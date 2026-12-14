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
        newGame: (seed) =>
          set({
            campaign: engine.newCampaign(seed),
            onTitle: false,
            report: null,
            briefOpen: false,
          }),
        resume: () => set({ onTitle: false }),
        toTitle: () => set({ onTitle: true, report: null }),
        startLevel: (id) => {
          update((c) => engine.startLevel(c, id))
          set({ briefOpen: true, report: null })
        },
        closeBrief: () => set({ briefOpen: false }),
        openBrief: () => set({ briefOpen: true }),
        buy: (tech) => update((c) => engine.buy(c, tech)),
        place: (spec) => update((c) => engine.placeNode(c, spec)),
        update: (uid, spec) => update((c) => engine.updateNode(c, uid, spec)),
        remove: (uid) => update((c) => engine.removeNode(c, uid)),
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
          update(engine.leaveLevel)
          set({ report: null, briefOpen: false })
        },
      }
    },
    {
      name: 'cuyops',
      // v10: campaña de niveles (diseño v2). Las partidas de la v1 no se migran.
      version: 10,
      migrate: (persisted, version) => {
        if (version < 10) return { campaign: null }
        return persisted as { campaign: CampaignState | null }
      },
      partialize: (state) => ({ campaign: state.campaign }),
    },
  ),
)
