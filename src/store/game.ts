import { create } from 'zustand'
import { CONFIGS } from '../content/configs.ts'
import { UPGRADES } from '../content/practices.ts'
import { persist } from 'zustand/middleware'
import * as engine from '../engine/run.ts'
import type { CardInstance, ConfigId, DayResult, DeckId, PracticeId, RunState, TeamId } from '../engine/types.ts'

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
  /** Coloca una carta de la mano con su configuración elegida. */
  placeWith: (uid: string, choice: engine.PlacementChoice) => void
  /** Reconfigura una carta del tablero antes de desplegar. */
  configure: (uid: string, choice: engine.PlacementChoice) => void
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
        placeWith: (uid, choice) => update((r) => engine.placeConfigured(r, uid, choice)),
        configure: (uid, choice) => update((r) => engine.configureCard(r, uid, choice)),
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
      // v9: clases de S3, RDS, DynamoDB, Lambda y Aurora (reemplazan «Ciclo de vida a Glacier» y la
      // mejora «DynamoDB aprovisionada»).
      version: 9,
      migrate: (persisted, version) => {
        const saved = persisted as { run?: (RunState & { unlockedTypes?: ConfigId[] }) | null } | null
        if (!saved?.run || version < 6) return { run: null }
        let run: RunState = saved.run
        // v6 y v7: lo que ya estaba puesto en alguna carta queda desbloqueado.
        if (version === 6 || version === 7) {
          const { unlockedTypes = [], ...rest } = saved.run
          const onCards = rest.deck.flatMap((c) =>
            (c.cfg ?? []).filter((x) => x.startsWith('tipo_') || x === 'spot' || x === 'multi_az'),
          )
          run = { ...rest, unlocked: [...new Set([...unlockedTypes, ...onCards])] }
        }
        // v8 y anteriores: se quitan configuraciones y mejoras que ya no existen (ciclo de vida a
        // Glacier, DynamoDB aprovisionada como mejora); ahora son clases.
        const known = (c: ConfigId) => c in CONFIGS
        const clean = (c: CardInstance): CardInstance => (c.cfg ? { ...c, cfg: c.cfg.filter(known) } : c)
        return {
          run: {
            ...run,
            upgrades: run.upgrades.filter((u) => u in UPGRADES),
            unlocked: run.unlocked.filter(known),
            deck: run.deck.map(clean),
            round: {
              ...run.round,
              hand: run.round.hand.map(clean),
              board: {
                borde: run.round.board.borde.map(clean),
                computo: run.round.board.computo.map(clean),
                datos: run.round.board.datos.map(clean),
                integracion: run.round.board.integracion.map(clean),
                seguridad: run.round.board.seguridad.map(clean),
              },
            },
          },
        }
      },
      partialize: (state) => ({ run: state.run }),
    },
  ),
)
