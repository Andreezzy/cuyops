import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as engine from '../engine/campaign.ts'
import type { CampaignState, DayResult, ServiceId, TechId } from '../engine/types.ts'

export type MapView = 'mapa' | 'libro' | 'tienda'

export interface BookFocus {
  service: ServiceId
  previewTech?: TechId
}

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
  /** Pantalla activa dentro del contexto de mapa (Mapa, Libro o Tienda). */
  mapView: MapView
  /** Ficha del Libro abierta (si hay una). */
  bookFocus: BookFocus | null
  /** Tecnología preseleccionada en el mostrador de la Tienda. */
  shopFocus: TechId | null
  /** Pantalla de fin de campaña abierta. */
  endOpen: boolean
  openEnd: () => void
  closeEnd: () => void
  setMapView: (view: MapView) => void
  setBookFocus: (focus: BookFocus | null) => void
  setShopFocus: (tech: TechId | null) => void
  inspectInBook: (service: ServiceId, previewTech?: TechId) => void
  focusInShop: (tech: TechId) => void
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
        mapView: 'mapa',
        bookFocus: null,
        shopFocus: null,
        endOpen: false,
        openEnd: () => set({ endOpen: true, mapView: 'mapa', bookFocus: null }),
        closeEnd: () => set({ endOpen: false }),
        setMapView: (view) =>
          set((s) => ({
            mapView: view,
            bookFocus: view === 'libro' ? s.bookFocus : null,
          })),
        setBookFocus: (focus) => set({ bookFocus: focus }),
        setShopFocus: (tech) => set({ shopFocus: tech }),
        inspectInBook: (service, previewTech) =>
          set({
            mapView: 'libro',
            bookFocus: previewTech ? { service, previewTech } : { service },
          }),
        focusInShop: (tech) => set({ mapView: 'tienda', bookFocus: null, shopFocus: tech }),
        newGame: (seed) =>
          set({
            campaign: engine.newCampaign(seed),
            onTitle: false,
            report: null,
            briefOpen: false,
            onMap: false,
            mapView: 'mapa',
            bookFocus: null,
            shopFocus: null,
            endOpen: false,
          }),
        resume: () => {
          update(engine.syncUnlockedMarket)
          set({ onTitle: false, mapView: 'mapa', bookFocus: null })
        },
        toTitle: () => set({ onTitle: true, report: null, mapView: 'mapa', bookFocus: null }),
        startLevel: (id) => {
          const play = get().campaign?.play
          // Volver a un nivel en curso lo retoma tal como quedó (no se vuelve a sortear la sorpresa).
          if (play && play.levelId === id && play.status === 'jugando') {
            set({ onMap: false, report: null, mapView: 'mapa', bookFocus: null })
            return
          }
          update((c) => engine.startLevel(c, id))
          set({ briefOpen: true, report: null, onMap: false, mapView: 'mapa', bookFocus: null })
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
            set({ onMap: true, report: null, briefOpen: false, mapView: 'mapa', bookFocus: null })
          else {
            update(engine.leaveLevel)
            set({ report: null, briefOpen: false, onMap: false, mapView: 'mapa', bookFocus: null })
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
