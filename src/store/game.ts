import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as engine from '../engine/run.ts'
import type { DayResult, DeckId, PracticeId, RunState, TeamId } from '../engine/types.ts'

interface GameStore {
  run: RunState | null
  /** Días recién simulados que la interfaz está animando. */
  simDays: DayResult[] | null
  /** Visor interactivo del catálogo de cartas («Manual de Guardia»). */
  catalogOpen: boolean
  openCatalog: () => void
  closeCatalog: () => void
  start: (seed: string, deckId: DeckId) => void
  choose: (index: number) => void
  delegate: () => void
  place: (uid: string) => void
  unplace: (uid: string) => void
  retire: (uid: string) => void
  redesign: (uids: string[]) => void
  deploy: () => void
  callSupport: () => void
  refactor: (uid: string) => void
  escalate: () => void
  dismissSim: () => void
  continueReview: () => void
  buy: (index: number) => void
  buyConfig: (index: number, uid: string) => void
  fire: (id: TeamId) => void
  sell: (id: PracticeId) => void
  removeCard: (uid: string) => void
  reroll: () => void
  leaveShop: () => void
  quit: () => void
}

export const useGame = create<GameStore>()(
  persist(
    (set, get) => {
      const update = (fn: (run: RunState) => RunState) => {
        const run = get().run
        if (run) set({ run: fn(run) })
      }
      return {
        run: null,
        simDays: null,
        catalogOpen: false,
        openCatalog: () => set({ catalogOpen: true }),
        closeCatalog: () => set({ catalogOpen: false }),
        start: (seed, deckId) => set({ run: engine.newRun(seed, deckId), simDays: null, catalogOpen: false }),
        choose: (index) => update((r) => engine.chooseContract(r, index)),
        delegate: () => update(engine.delegateContract),
        place: (uid) => update((r) => engine.placeCard(r, uid)),
        unplace: (uid) => update((r) => engine.returnCard(r, uid)),
        retire: (uid) => update((r) => engine.retireCard(r, uid)),
        redesign: (uids) => update((r) => engine.redesign(r, uids)),
        deploy: () => {
          const run = get().run
          if (!run) return
          const before = run.round.days.length
          const next = engine.deploy(run)
          set({ run: next, simDays: next.round.days.slice(before) })
        },
        callSupport: () => update(engine.callSupport),
        refactor: (uid) => update((r) => engine.refactorDebt(r, uid)),
        escalate: () => update(engine.escalateSla),
        dismissSim: () => set({ simDays: null }),
        continueReview: () => update(engine.continueAfterReview),
        buy: (index) => update((r) => engine.buy(r, index)),
        buyConfig: (index, uid) => update((r) => engine.buyConfig(r, index, uid)),
        fire: (id) => update((r) => engine.fireTeam(r, id)),
        sell: (id) => update((r) => engine.sellPractice(r, id)),
        removeCard: (uid) => update((r) => engine.removeCard(r, uid)),
        reroll: () => update(engine.reroll),
        leaveShop: () => update(engine.leaveShop),
        quit: () => set({ run: null, simDays: null, catalogOpen: false }),
      }
    },
    {
      name: 'cuyops',
      // v6: el Equipo. Las partidas guardadas con versiones anteriores se descartan.
      version: 6,
      migrate: () => ({ run: null }),
      partialize: (state) => ({ run: state.run }),
    },
  ),
)
