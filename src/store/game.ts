import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as engine from '../engine/campaign.ts'
import { saveRun } from '../api/client.ts'
import { applyFreeAction } from '../engine/replay.ts'
import { useSession } from './session.ts'
import type { CampaignState, DayResult, FreeAction, ServiceId, TechId } from '../engine/types.ts'

export type MapView = 'mapa' | 'libro' | 'tienda'

/** Campaña (aprender cliente por cliente) o modo libre (clientes al azar hasta que se va uno). */
export type GameMode = 'campaña' | 'libre'

/** Mejor partida del modo libre en este navegador. */
export interface FreeBest {
  score: number
  clients: number
  /** Semilla de esa partida: si es la que acaba de terminar, es un récord nuevo. */
  seed: string
}

/** El estado de la partida que se está jugando, según el modo. */
export function activeGame(s: {
  mode: GameMode
  campaign: CampaignState | null
  free: CampaignState | null
}): CampaignState | null {
  return s.mode === 'libre' ? s.free : s.campaign
}

export const randomSeed = () => Math.random().toString(36).slice(2, 8).toUpperCase()

/** La partida libre como récord, si supera el puntaje del mejor guardado. */
function betterRun(run: CampaignState, best: FreeBest | null): FreeBest | null {
  const score = run.free?.score ?? 0
  if (score === 0 || (best && score <= best.score)) return null
  return { score, clients: run.free?.completed ?? 0, seed: run.seed }
}

export interface BookFocus {
  service: ServiceId
  previewTech?: TechId
}

interface GameStore {
  campaign: CampaignState | null
  /** Partida del modo libre (aparte de la campaña). */
  free: CampaignState | null
  /** Modo que se está jugando. */
  mode: GameMode
  /** Mejor partida del modo libre. */
  freeBest: FreeBest | null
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
  /** Modo libre: retoma la partida en curso o empieza una nueva. */
  startFree: () => void
  /** Modo libre: partida nueva (la anterior se descarta). */
  newFreeRun: () => void
  /**
   * Modo libre: deja la partida en curso y empieza otra. Con sesión iniciada, la que se deja se
   * envía igual a la tabla de líderes (termina con el puntaje que tenía).
   */
  restartFreeRun: () => void
  /** Modo libre: llega el siguiente cliente. */
  nextClient: () => void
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
      /** Aplica una acción del motor a la partida del modo activo. */
      const update = (fn: (c: CampaignState) => CampaignState) => {
        const s = get()
        if (s.mode === 'libre') {
          if (s.free) set({ free: fn(s.free) })
        } else if (s.campaign) set({ campaign: fn(s.campaign) })
      }
      /** Modo libre: cada acción pasa por el registro, para poder repetir y validar la partida. */
      const record = (action: FreeAction) => {
        const run = get().free
        if (run) set({ free: applyFreeAction(run, action) })
      }
      return {
        campaign: null,
        free: null,
        mode: 'campaña',
        freeBest: null,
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
            mode: 'campaña',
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
          set({ mode: 'campaña' })
          update(engine.syncUnlockedMarket)
          set({ onTitle: false, mapView: 'mapa', bookFocus: null })
        },
        startFree: () => {
          const run = get().free
          if (!run || run.free?.over) {
            get().newFreeRun()
            return
          }
          const fresh = run.play?.status === 'jugando' && run.play.days.length === 0
          set({
            mode: 'libre',
            onTitle: false,
            onMap: false,
            report: null,
            briefOpen: fresh,
            mapView: 'mapa',
            bookFocus: null,
            endOpen: false,
          })
        },
        newFreeRun: () =>
          set({
            free: engine.newFreeRun(randomSeed()),
            mode: 'libre',
            onTitle: false,
            onMap: false,
            report: null,
            briefOpen: true,
            mapView: 'mapa',
            bookFocus: null,
            shopFocus: null,
            endOpen: false,
          }),
        restartFreeRun: () => {
          const run = get().free
          if (run?.free && !run.free.over) {
            const ended = applyFreeAction(run, { t: 'quit' })
            const best = betterRun(ended, get().freeBest)
            if (best) set({ freeBest: best })
            if (ended.free && ended.free.score > 0 && useSession.getState().profile)
              void saveRun(ended.seed, ended.free.actions, ended.free.score)
          }
          get().newFreeRun()
        },
        nextClient: () => {
          record({ t: 'next' })
          set({ report: null, briefOpen: true, mapView: 'mapa', bookFocus: null })
        },
        toTitle: () => set({ onTitle: true, report: null, mapView: 'mapa', bookFocus: null }),
        startLevel: (id) => {
          const play = get().campaign?.play
          // Volver a un nivel en curso lo retoma tal como quedó (no se vuelve a sortear la sorpresa).
          if (play && play.levelId === id && play.status === 'jugando') {
            set({ mode: 'campaña', onMap: false, report: null, mapView: 'mapa', bookFocus: null })
            return
          }
          set({ mode: 'campaña' })
          update((c) => engine.startLevel(c, id))
          set({ briefOpen: true, report: null, onMap: false, mapView: 'mapa', bookFocus: null })
        },
        closeBrief: () => set({ briefOpen: false }),
        openBrief: () => set({ briefOpen: true }),
        buy: (tech) =>
          get().mode === 'libre' ? record({ t: 'buy', tech }) : update((c) => engine.buy(c, tech)),
        place: (spec) =>
          get().mode === 'libre'
            ? record({ t: 'place', spec })
            : update((c) => engine.placeNode(c, spec)),
        update: (uid, spec) =>
          get().mode === 'libre'
            ? record({ t: 'update', uid, spec })
            : update((c) => engine.updateNode(c, uid, spec)),
        remove: (uid) =>
          get().mode === 'libre'
            ? record({ t: 'remove', uid })
            : update((c) => engine.removeNode(c, uid)),
        replace: (uid) =>
          get().mode === 'libre'
            ? record({ t: 'replace', uid })
            : update((c) => engine.replaceNode(c, uid)),
        runDay: () => {
          const s = get()
          const c = activeGame(s)
          if (!c?.play || c.play.status !== 'jugando') return
          const next = s.mode === 'libre' ? applyFreeAction(c, { t: 'day' }) : engine.runDay(c)
          const report = next.play?.days.at(-1) ?? null
          if (s.mode === 'libre') {
            const best = betterRun(next, s.freeBest)
            set({ free: next, report, ...(best ? { freeBest: best } : {}) })
          } else set({ campaign: next, report })
        },
        closeReport: () => set({ report: null }),
        retry: () => {
          update(engine.retryLevel)
          set({ report: null, briefOpen: true })
        },
        leave: () => {
          const play = activeGame(get())?.play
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
      // anteriores no se migran. v12: modo libre (se guarda aparte; la campaña se conserva).
      // v13: puntaje del modo libre (la partida libre y el récord anteriores se descartan).
      // v14: la partida libre registra sus acciones (las anteriores no se pueden validar).
      version: 14,
      migrate: (persisted, version) => {
        if (version < 11) return { campaign: null, free: null, freeBest: null }
        const p = persisted as { campaign: CampaignState | null }
        if (version < 13) return { campaign: p.campaign, free: null, freeBest: null }
        if (version < 14) {
          const q = persisted as Pick<GameStore, 'campaign' | 'freeBest'>
          return { campaign: q.campaign, free: null, freeBest: q.freeBest }
        }
        return persisted as Pick<GameStore, 'campaign' | 'free' | 'freeBest'>
      },
      partialize: (state) => ({
        campaign: state.campaign,
        free: state.free,
        freeBest: state.freeBest,
      }),
    },
  ),
)
