import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import { CARDS } from '../../content/cards.ts'
import {
  CARD_IDS,
  DEBT_CARD_IDS,
  DEBT_GUIDES,
  LAYER_SUMMARY,
  SPECIALTIES,
  TEAM_GROUPS,
  TEAM_IDS,
  activePillarsOf,
  getCardRelations,
  groupOfTeam,
  matchesServiceQuery,
  sandboxBlocker,
  toggleSandboxConfig,
} from '../../content/catalog.ts'
import { PRACTICE_IDS, PRACTICES } from '../../content/practices.ts'
import { CONFIG_SLOTS, CONFIGS, effectiveId, usesSlot } from '../../content/configs.ts'
import { TEAM } from '../../content/team.ts'
import { BALANCE, BOSS_POOL, BOSSES, priceForAct, pricesByActText } from '../../content/world.ts'
import { teamSellValueForAct } from '../../engine/run.ts'
import {
  LAYERS,
  PILLARS,
  type BossId,
  type CardId,
  type ConfigId,
  type Layer,
  type Pillar,
  type Rarity,
  type TeamId,
} from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Card } from '../components/Card.tsx'
import { CatalogCard3D, TeamCard, type ShowcaseTarget } from '../components/CatalogCard3D.tsx'
import { Cuy, Sprite, type CuyMood } from '../components/Sprite.tsx'
import { LAYER_INFO, PILLAR_INFO, costLabel, fmtMoney } from '../format.ts'

type CatalogTab = 'servicios' | 'equipo' | 'deuda' | 'jefes' | 'practicas'

const TAB_ORDER: CatalogTab[] = ['servicios', 'equipo', 'deuda', 'jefes', 'practicas']

const BOSS_IDS = Object.keys(BOSSES) as BossId[]

/** En qué acto puede aparecer cada jefe. */
const bossAct = (id: BossId) => BOSS_POOL.findIndex((pool) => pool.includes(id)) + 1

const FOCUSABLE = 'button:not([disabled]), input, select, textarea, [href], [tabindex]:not([tabindex="-1"])'

/**
 * Diálogo modal accesible: al abrirse mueve el foco adentro, Tab no sale del diálogo y al cerrarse
 * el foco vuelve a donde estaba. `active` permite pausarlo mientras otro diálogo está encima.
 */
function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return
    const node = ref.current
    if (!node) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!node.contains(document.activeElement)) node.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      if (previous?.isConnected) previous.focus()
    }
  }, [ref, active])
}
type LayerFilter = 'todas' | Layer

const RARITY_NAME: Record<Rarity, string> = {
  inicial: 'Inicial',
  comun: 'Común',
  poco_comun: 'Poco común',
  rara: 'Rara',
  legendaria: 'Legendaria',
}

type InspectedItem =
  | { kind: 'service'; cardId: CardId }
  | { kind: 'team'; teamId: TeamId }
  | { kind: 'debt'; cardId: CardId }

function itemKey(item: InspectedItem): string {
  if (item.kind === 'team') return `cat-team-${item.teamId}`
  return `cat-${item.kind}-${item.cardId}`
}

export function CatalogScreen() {
  const run = useGame((s) => s.run)
  const closeCatalog = useGame((s) => s.closeCatalog)

  const [tab, setTab] = useState<CatalogTab>('servicios')
  const [layerFilter, setLayerFilter] = useState<LayerFilter>('todas')
  const [pillarFilter, setPillarFilter] = useState<Pillar | 'todos'>('todos')
  const [query, setQuery] = useState('')
  const [onlyOwned, setOnlyOwned] = useState(false)

  const [inspected, setInspected] = useState<InspectedItem | null>(null)
  const [sandboxCfg, setSandboxCfg] = useState<ConfigId[]>([])
  const [focusSignal, setFocusSignal] = useState(0)
  const overlayRef = useRef<HTMLDivElement>(null)
  useFocusTrap(overlayRef, inspected === null)

  // Conteo de cartas y equipo que el jugador posee en la partida actual (si la hay).
  const ownedByCard = useMemo(() => {
    const map = new Map<CardId, ConfigId[][]>()
    if (!run) return map
    for (const c of run.deck) {
      const list = map.get(c.id) ?? []
      list.push(c.cfg ? [...c.cfg] : [])
      map.set(c.id, list)
    }
    return map
  }, [run])

  // Servicios visibles según filtros activos.
  const filteredServiceSet = useMemo(() => {
    const set = new Set<CardId>()
    for (const id of CARD_IDS) {
      if (layerFilter !== 'todas' && CARDS[id].layer !== layerFilter) continue
      if (onlyOwned && run && !ownedByCard.has(id)) continue
      if (pillarFilter !== 'todos') {
        const rel = getCardRelations(id)
        const baseMatches = CARDS[id].pillar === pillarFilter
        const cfgMatches = rel.configs.some((c) => CONFIGS[c].pillar === pillarFilter)
        if (!baseMatches && !cfgMatches) continue
      }
      if (!matchesServiceQuery(id, query)) continue
      set.add(id)
    }
    return set
  }, [layerFilter, onlyOwned, ownedByCard, pillarFilter, query, run])

  // Secuencia plana del tablero actual para navegar con ← y → dentro del visor 3D.
  const navigationList = useMemo<InspectedItem[]>(() => {
    if (tab === 'servicios') {
      return SPECIALTIES.flatMap((sp) =>
        sp.cards.filter((id) => filteredServiceSet.has(id)).map((cardId): InspectedItem => ({ kind: 'service', cardId })),
      )
    }
    if (tab === 'equipo') {
      return TEAM_GROUPS.flatMap((g) => g.members.map((teamId): InspectedItem => ({ kind: 'team', teamId })))
    }
    if (tab === 'deuda') return DEBT_CARD_IDS.map((cardId): InspectedItem => ({ kind: 'debt', cardId }))
    return []
  }, [filteredServiceSet, tab])

  const currentNavIndex = useMemo(() => {
    if (!inspected) return -1
    const key = itemKey(inspected)
    return navigationList.findIndex((x) => itemKey(x) === key)
  }, [inspected, navigationList])

  const openItem = (item: InspectedItem, initialCfg: ConfigId[] = []) => {
    setInspected(item)
    setSandboxCfg(initialCfg)
    setFocusSignal(0)
  }

  const stepInspection = (delta: -1 | 1) => {
    if (navigationList.length === 0) return
    const nextIdx =
      currentNavIndex < 0
        ? 0
        : (currentNavIndex + delta + navigationList.length) % navigationList.length
    const next = navigationList[nextIdx]
    if (next) openItem(next)
  }

  // Atajos de teclado: Esc cierra primero el visor 3D y luego el catálogo; ←/→ cambia de carta.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (inspected) setInspected(null)
        else closeCatalog()
      } else if (inspected && e.key === 'ArrowLeft') {
        e.preventDefault()
        stepInspection(-1)
      } else if (inspected && e.key === 'ArrowRight') {
        e.preventDefault()
        stepInspection(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Reacción del Cuy guía en la cabecera del tablero.
  const guide: { mood: CuyMood; say: string } = useMemo(() => {
    if (tab === 'deuda') {
      return {
        mood: 'panico',
        say: '¡Ojo con los atajos! Toca una carta de deuda para ver cómo entra al mazo y cómo limpiarla.',
      }
    }
    if (tab === 'equipo') {
      return {
        mood: 'feliz',
        say: 'El Equipo son tus comodines de guardia: cada cuy cambia las reglas de toda la partida.',
      }
    }
    if (layerFilter !== 'todas') {
      return {
        mood: layerFilter === 'seguridad' ? 'casco' : 'normal',
        say: LAYER_SUMMARY[layerFilter],
      }
    }
    return {
      mood: 'normal',
      say: 'Toca cualquier carta del tablero para sacarla en 3D y probar sus configuraciones en la mesa.',
    }
  }, [layerFilter, tab])

  const countByLayer = useMemo(() => {
    const counts: Record<Layer, number> = { borde: 0, computo: 0, datos: 0, integracion: 0, seguridad: 0 }
    for (const id of CARD_IDS) counts[CARDS[id].layer]++
    return counts
  }, [])

  return (
    <LayoutGroup id="cuyops-catalog">
      <motion.div
        className="catalog-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
        role="dialog"
        aria-modal="true"
        aria-label="Manual de Guardia y Catálogo de Cartas"
        ref={overlayRef}
      >
        <div className="catalog-shell">
          <header className="px-panel catalog-header">
            <div className="catalog-hero">
              <Cuy mood={guide.mood} size={76} say={guide.say} />
              <div className="catalog-title-block">
                <div className="panel-title">Terminal de consulta</div>
                <h1 className="px-title">Manual de Guardia · Cartas</h1>
                <p className="muted small">
                  Explora cada servicio por su especialidad y presiona una carta para inspeccionarla en 3D y probar su
                  mesa de configuraciones. Costos y capacidades relativos para el juego.
                </p>
              </div>
            </div>

            <div className="catalog-top-controls">
              <div
                className="catalog-tabs"
                role="tablist"
                aria-label="Secciones del catálogo"
                onKeyDown={(e: ReactKeyboardEvent<HTMLDivElement>) => {
                  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
                  e.preventDefault()
                  const step = e.key === 'ArrowRight' ? 1 : -1
                  const next = TAB_ORDER[(TAB_ORDER.indexOf(tab) + step + TAB_ORDER.length) % TAB_ORDER.length]
                  if (!next) return
                  setTab(next)
                  setInspected(null)
                  e.currentTarget.querySelector<HTMLButtonElement>(`[data-tab="${next}"]`)?.focus()
                }}
              >
                {TAB_ORDER.map((id) => {
                  const label = {
                    servicios: `Servicios AWS (${CARD_IDS.length})`,
                    equipo: `El Equipo (${TEAM_IDS.length})`,
                    deuda: `Deuda Técnica (${DEBT_CARD_IDS.length})`,
                    jefes: `Jefes (${BOSS_IDS.length})`,
                    practicas: `Buenas prácticas (${PRACTICE_IDS.length})`,
                  }[id]
                  const selected = tab === id
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      data-tab={id}
                      aria-selected={selected}
                      tabIndex={selected ? 0 : -1}
                      className={`btn ${selected ? (id === 'deuda' ? 'btn-danger' : 'btn-primary') : ''}`}
                      onClick={() => {
                        setTab(id)
                        setInspected(null)
                      }}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>

              <button type="button" className="btn btn-ghost" onClick={closeCatalog}>
                ← {run ? 'Volver a la partida' : 'Volver al inicio'} (Esc)
              </button>
            </div>
          </header>

          {tab === 'servicios' && (
            <>
              <section className="px-panel catalog-filters" aria-label="Filtros por capa y especialidad">
                <div className="catalog-layer-bar" role="group" aria-label="Filtrar por capa de arquitectura">
                  <button
                    type="button"
                    aria-pressed={layerFilter === 'todas'}
                    className={`btn btn-small ${layerFilter === 'todas' ? 'btn-primary' : ''}`}
                    onClick={() => setLayerFilter('todas')}
                  >
                    Todas las capas ({CARD_IDS.length})
                  </button>
                  {LAYERS.map((layer) => (
                    <button
                      key={layer}
                      type="button"
                      aria-pressed={layerFilter === layer}
                      className={`btn btn-small catalog-layer-btn layer-${layer} ${layerFilter === layer ? 'is-active' : ''}`}
                      onClick={() => setLayerFilter(layer)}
                    >
                      <Sprite name={LAYER_INFO[layer].art} size={22} />
                      <span>{LAYER_INFO[layer].name}</span>
                      <span className="num">({countByLayer[layer]})</span>
                    </button>
                  ))}
                </div>

                <div className="catalog-search-row">
                  <label className="catalog-search">
                    <span className="sr-only">Buscar servicio</span>
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Buscar servicio, especialidad, requisito, combo o defensa (ej. IA, DDoS, caché, SQL)…"
                    />
                  </label>

                  <div className="catalog-pillar-bar" role="group" aria-label="Filtrar por pilar Well-Architected">
                    <button
                      type="button"
                      aria-pressed={pillarFilter === 'todos'}
                      className={`btn btn-mini ${pillarFilter === 'todos' ? 'btn-primary' : ''}`}
                      onClick={() => setPillarFilter('todos')}
                    >
                      Todos los pilares
                    </button>
                    {PILLARS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={pillarFilter === p}
                        className={`pillar-tag p-${p} catalog-pillar-btn ${pillarFilter === p ? 'on is-picked' : 'off'}`}
                        onClick={() => setPillarFilter((cur) => (cur === p ? 'todos' : p))}
                        title={PILLAR_INFO[p].name}
                      >
                        {PILLAR_INFO[p].short}
                      </button>
                    ))}
                    {run && (
                      <button
                        type="button"
                        aria-pressed={onlyOwned}
                        className={`btn btn-mini ${onlyOwned ? 'btn-primary' : ''}`}
                        onClick={() => setOnlyOwned((v) => !v)}
                      >
                        En tu mazo ({ownedByCard.size})
                      </button>
                    )}
                    {(query || pillarFilter !== 'todos' || layerFilter !== 'todas' || onlyOwned) && (
                      <button
                        type="button"
                        className="btn btn-mini btn-ghost"
                        onClick={() => {
                          setQuery('')
                          setPillarFilter('todos')
                          setLayerFilter('todas')
                          setOnlyOwned(false)
                        }}
                      >
                        Limpiar filtros
                      </button>
                    )}
                  </div>
                </div>
              </section>

              <section className="board catalog-board" aria-label="Tablero de especialidades AWS">
                {SPECIALTIES.map((specialty) => {
                  const visibleCards = specialty.cards.filter((id) => filteredServiceSet.has(id))
                  if (visibleCards.length === 0) return null
                  const layerInfo = LAYER_INFO[specialty.layer]
                  return (
                    <div key={specialty.id} className={`board-row catalog-lane layer-${specialty.layer}`}>
                      <div className="board-label catalog-lane-label">
                        <div className="catalog-lane-head">
                          <Sprite name={layerInfo.art} size={36} />
                          <span className="catalog-lane-layer">{layerInfo.name}</span>
                        </div>
                        <strong className="catalog-lane-title">{specialty.name}</strong>
                        <p className="muted small catalog-lane-role">{specialty.role}</p>
                      </div>

                      <div className="board-slots catalog-slots">
                        {visibleCards.map((cardId, i) => {
                          const def = CARDS[cardId]
                          const rel = getCardRelations(cardId)
                          const owned = ownedByCard.get(cardId)
                          const isOpen = inspected?.kind === 'service' && inspected.cardId === cardId
                          return (
                            <div
                              key={cardId}
                              className={`catalog-card-slot rarity-${def.rarity} ${isOpen ? 'is-inspected' : ''}`}
                            >
                              <span className="rarity-tag">{RARITY_NAME[def.rarity]}</span>
                              {owned && owned.length > 0 && (
                                <span className="owned-tag" title="Copias en tu mazo actual">
                                  En tu mazo ×{owned.length}
                                </span>
                              )}
                              <Card
                                id={cardId}
                                layoutId={`cat-service-${cardId}`}
                                floating={!isOpen}
                                index={i}
                                onClick={() => openItem({ kind: 'service', cardId })}
                                footer={
                                  <span className="catalog-card-meta small">
                                    {rel.configs.length > 0
                                      ? `⚙ ${rel.configs.length} config.`
                                      : 'Inspeccionar 3D →'}
                                  </span>
                                }
                              />
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}

                {filteredServiceSet.size === 0 && (
                  <div className="px-panel catalog-empty">
                    <p>Ninguna carta coincide con los filtros actuales.</p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setQuery('')
                        setPillarFilter('todos')
                        setLayerFilter('todas')
                        setOnlyOwned(false)
                      }}
                    >
                      Mostrar todas las cartas
                    </button>
                  </div>
                )}
              </section>
            </>
          )}

          {tab === 'equipo' && (
            <section className="board catalog-board" aria-label="Tablero del Equipo de Guardia">
              {TEAM_GROUPS.map((group) => (
                <div key={group.id} className="board-row catalog-lane layer-integracion">
                  <div className="board-label catalog-lane-label">
                    <div className="catalog-lane-head">
                      <Sprite name="cuy-feliz" size={36} />
                      <span className="catalog-lane-layer">El Equipo</span>
                    </div>
                    <strong className="catalog-lane-title">{group.name}</strong>
                    <p className="muted small catalog-lane-role">{group.role}</p>
                  </div>
                  <div className="board-slots catalog-slots">
                    {group.members.map((teamId, i) => {
                      const def = TEAM[teamId]
                      const hired = run?.team.includes(teamId) ?? false
                      const isOpen = inspected?.kind === 'team' && inspected.teamId === teamId
                      return (
                        <div
                          key={teamId}
                          className={`catalog-card-slot rarity-${def.rarity} ${isOpen ? 'is-inspected' : ''}`}
                        >
                          {hired && <span className="owned-tag">Contratado ✓</span>}
                          <TeamCard
                            id={teamId}
                            layoutId={`cat-team-${teamId}`}
                            floating={!isOpen}
                            index={i}
                            onClick={() => openItem({ kind: 'team', teamId })}
                            footer={<span className="catalog-card-meta small">Inspeccionar 3D →</span>}
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </section>
          )}

          {tab === 'deuda' && (
            <section className="board catalog-board" aria-label="Tablero de Deuda Técnica">
              <div className="board-row catalog-lane catalog-lane-debt">
                <div className="board-label catalog-lane-label">
                  <div className="catalog-lane-head">
                    <Sprite name="cuy-panico" size={36} />
                    <span className="catalog-lane-layer neg">Riesgo Operativo</span>
                  </div>
                  <strong className="catalog-lane-title">Cartas de Deuda Técnica</strong>
                  <p className="muted small catalog-lane-role">
                    Contaminan tu mazo cuando tomas atajos en producción. Ocupan espacio en tu mano y restan
                    Satisfacción hasta que las refactorizas o desmantelas.
                  </p>
                </div>
                <div className="board-slots catalog-slots">
                  {DEBT_GUIDES.map((debt, i) => {
                    const count = ownedByCard.get(debt.id)?.length ?? 0
                    const isOpen = inspected?.kind === 'debt' && inspected.cardId === debt.id
                    return (
                      <div key={debt.id} className={`catalog-card-slot ${isOpen ? 'is-inspected' : ''}`}>
                        {run && count > 0 && <span className="owned-tag is-bad">En tu mazo ×{count}</span>}
                        <Card
                          id={debt.id}
                          layoutId={`cat-debt-${debt.id}`}
                          floating={!isOpen}
                          index={i}
                          onClick={() => openItem({ kind: 'debt', cardId: debt.id })}
                          footer={<span className="catalog-card-meta small debt-pay">Ver origen y cura →</span>}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>
          )}

          {tab === 'jefes' && (
            <section className="px-panel catalog-list" aria-label="Jefes de cada acto">
              <p className="muted small">
                El último contrato de cada acto es un jefe que cambia una regla del juego. Lo ves desde la tienda
                anterior, así que puedes prepararte.
              </p>
              <div className="catalog-grid">
                {BOSS_IDS.map((id) => {
                  const def = BOSSES[id]
                  return (
                    <article key={id} className="catalog-tile boss-tile">
                      <div className="catalog-tile-head">
                        <Sprite name={`jefe-${id}`} fallback="cuy-panico" size={56} />
                        <div>
                          <span className="chip">Acto {bossAct(id)}</span>
                          <strong>{def.name}</strong>
                        </div>
                      </div>
                      <p>{def.rule}</p>
                      <p className="small pos">Contra: {def.counters}</p>
                      <p className="small muted">{def.concept}</p>
                    </article>
                  )
                })}
              </div>
            </section>
          )}

          {tab === 'practicas' && (
            <section className="px-panel catalog-list" aria-label="Buenas prácticas">
              <p className="muted small">
                Mejoras permanentes que se compran en la tienda (máximo {BALANCE.maxPractices} a la vez) y se pueden
                vender por la mitad.
              </p>
              <div className="catalog-grid">
                {PRACTICE_IDS.map((id) => {
                  const def = PRACTICES[id]
                  const owned = run?.practices.includes(id) ?? false
                  return (
                    <article key={id} className="practice-tile catalog-tile">
                      <div className="practice-title">
                        <span className="practice-kind">{def.kind}</span> {def.name}
                        {owned && <span className="chip chip-safe">La tienes ✓</span>}
                      </div>
                      <p>{def.effect}</p>
                      <p className="muted small">{def.concept}</p>
                      <p className="small gold">Tienda: {pricesByActText(def.price)} (actos 1 / 2 / 3)</p>
                    </article>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        <AnimatePresence>
          {inspected && (
            <ShowcaseModal
              inspected={inspected}
              sandboxCfg={sandboxCfg}
              focusSignal={focusSignal}
              navIndex={currentNavIndex}
              navTotal={navigationList.length}
              ownedByCard={ownedByCard}
              hiredTeam={run?.team ?? null}
              hasActiveRun={run !== null}
              onClose={() => setInspected(null)}
              onStep={stepInspection}
              onToggleConfig={(cardId, cfgId) => {
                setSandboxCfg((cur) => toggleSandboxConfig(cardId, cur, cfgId))
                setFocusSignal((n) => n + 1)
              }}
              onSetConfigs={(cfgs) => {
                setSandboxCfg(cfgs)
                setFocusSignal((n) => n + 1)
              }}
              onJumpToService={(partnerId) => {
                // Se limpian los filtros para que la carta destino esté en la lista (y el contador sea real).
                setTab('servicios')
                setQuery('')
                setPillarFilter('todos')
                setLayerFilter('todas')
                setOnlyOwned(false)
                openItem({ kind: 'service', cardId: partnerId })
              }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  )
}

interface ShowcaseModalProps {
  inspected: InspectedItem
  sandboxCfg: readonly ConfigId[]
  focusSignal: number
  navIndex: number
  navTotal: number
  ownedByCard: Map<CardId, ConfigId[][]>
  hiredTeam: readonly TeamId[] | null
  hasActiveRun: boolean
  onClose: () => void
  onStep: (delta: -1 | 1) => void
  onToggleConfig: (cardId: CardId, cfgId: ConfigId) => void
  onSetConfigs: (cfgs: ConfigId[]) => void
  onJumpToService: (cardId: CardId) => void
}

function ShowcaseModal({
  inspected,
  sandboxCfg,
  focusSignal,
  navIndex,
  navTotal,
  ownedByCard,
  hiredTeam,
  hasActiveRun,
  onClose,
  onStep,
  onToggleConfig,
  onSetConfigs,
  onJumpToService,
}: ShowcaseModalProps) {
  const modalRef = useRef<HTMLDivElement>(null)
  useFocusTrap(modalRef, true)
  const target: ShowcaseTarget =
    inspected.kind === 'service'
      ? { kind: 'service', cardId: inspected.cardId, cfg: sandboxCfg }
      : inspected.kind === 'debt'
        ? { kind: 'debt', cardId: inspected.cardId }
        : { kind: 'team', teamId: inspected.teamId }

  return (
    <motion.div
      className="showcase-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Inspector 3D de carta"
      ref={modalRef}
    >
      <div className="showcase-modal">
        <div className="showcase-topbar">
          <div className="showcase-nav">
            {navTotal > 1 && (
              <>
                <button type="button" className="btn btn-small" onClick={() => onStep(-1)} title="Anterior (←)">
                  ← Anterior
                </button>
                <span className="num muted">
                  {navIndex >= 0 ? navIndex + 1 : '—'} / {navTotal}
                </span>
                <button type="button" className="btn btn-small" onClick={() => onStep(1)} title="Siguiente (→)">
                  Siguiente →
                </button>
              </>
            )}
          </div>
          <button type="button" className="btn btn-primary btn-small" onClick={onClose}>
            ✕ Volver al tablero (Esc)
          </button>
        </div>

        <div className="showcase-body">
          <CatalogCard3D target={target} layoutId={itemKey(inspected)} focusSignal={focusSignal} />

          <div className="px-panel showcase-detail">
            {inspected.kind === 'service' && (
              <ServiceDetail
                cardId={inspected.cardId}
                sandboxCfg={sandboxCfg}
                ownedCopies={ownedByCard.get(inspected.cardId) ?? []}
                hasActiveRun={hasActiveRun}
                onToggleConfig={(cfgId) => onToggleConfig(inspected.cardId, cfgId)}
                onSetConfigs={onSetConfigs}
                onJumpToService={onJumpToService}
              />
            )}

            {inspected.kind === 'team' && (
              <TeamDetail
                teamId={inspected.teamId}
                hired={hiredTeam?.includes(inspected.teamId) ?? false}
                hasActiveRun={hasActiveRun}
              />
            )}

            {inspected.kind === 'debt' && (
              <DebtDetail
                cardId={inspected.cardId}
                ownedCount={ownedByCard.get(inspected.cardId)?.length ?? 0}
                hasActiveRun={hasActiveRun}
              />
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function ServiceDetail({
  cardId,
  sandboxCfg,
  ownedCopies,
  hasActiveRun,
  onToggleConfig,
  onSetConfigs,
  onJumpToService,
}: {
  cardId: CardId
  sandboxCfg: readonly ConfigId[]
  ownedCopies: ConfigId[][]
  hasActiveRun: boolean
  onToggleConfig: (cfgId: ConfigId) => void
  onSetConfigs: (cfgs: ConfigId[]) => void
  onJumpToService: (cardId: CardId) => void
}) {
  const baseDef = CARDS[cardId]
  const effId = effectiveId(cardId, sandboxCfg)
  const effDef = CARDS[effId]
  const rel = useMemo(() => getCardRelations(cardId), [cardId])
  const activePillars = useMemo(() => activePillarsOf(cardId, sandboxCfg), [cardId, sandboxCfg])
  const layerInfo = LAYER_INFO[baseDef.layer]
  const shopPrices = pricesByActText(BALANCE.cardPrice[baseDef.rarity])

  return (
    <div className="detail-stack">
      <div className="detail-badges">
        <span className={`chip detail-layer-chip layer-${baseDef.layer}`}>{layerInfo.name}</span>
        <span className="chip chip-alt">{rel.specialty.name}</span>
        <span className="chip">{RARITY_NAME[baseDef.rarity]}</span>
        <span className="chip" title="Precio en la tienda en los actos 1, 2 y 3">
          Tienda: {shopPrices}
        </span>
      </div>

      <div className="detail-head">
        <div>
          <h2 className="px-title detail-title">{effDef.name}</h2>
          <p className="muted small">{rel.specialty.role}</p>
        </div>
        <div className="detail-live-stats num">
          {effDef.capacityText !== '—' && <span className="pos">{effDef.capacityText}</span>}
          <span className="gold">{costLabel(effId, sandboxCfg)}</span>
        </div>
      </div>

      <div className="pillars" aria-label="Pilares de Well-Architected cubiertos con esta configuración">
        {PILLARS.map((p) => (
          <span
            key={p}
            className={`pillar-tag p-${p} ${activePillars.includes(p) ? 'on' : 'off'}`}
            title={PILLAR_INFO[p].name}
          >
            {PILLAR_INFO[p].short} · {PILLAR_INFO[p].name}
          </span>
        ))}
      </div>

      {hasActiveRun && (
        <div className={`detail-owned-box ${ownedCopies.length > 0 ? 'is-owned' : ''}`}>
          {ownedCopies.length === 0 ? (
            <span className="muted small">No tienes copias de este servicio en tu mazo actual.</span>
          ) : (
            <div className="detail-owned-copies">
              <strong className="pos small">En tu mazo actual: {ownedCopies.length} copia(s)</strong>
              <div className="chips">
                {ownedCopies.map((copyCfg, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="btn btn-mini"
                    onClick={() => onSetConfigs(copyCfg)}
                    title="Cargar esta configuración en la mesa 3D"
                  >
                    Copia #{idx + 1}:{' '}
                    {copyCfg.length > 0 ? copyCfg.map((c) => CONFIGS[c].short).join(' + ') : 'Sin configurar'}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {rel.configs.length > 0 && (
        <section className="workbench-box" aria-label="Mesa de Configuración en Vivo">
          <div className="workbench-head">
            <div>
              <span className="condition-label">Mesa de configuración en vivo</span>
              <strong>
                {' '}
                Ranuras equipadas:{' '}
                <span className="num gold">
                  {sandboxCfg.filter(usesSlot).length}/{CONFIG_SLOTS}
                </span>
              </strong>
            </div>
            {sandboxCfg.length > 0 && (
              <button type="button" className="btn btn-mini btn-ghost" onClick={() => onSetConfigs([])}>
                Limpiar ranuras
              </button>
            )}
          </div>
          <p className="muted small">
            Prueba hasta {CONFIG_SLOTS} configuraciones sobre la carta 3D para ver cómo evolucionan su capacidad, costo
            y defensas, con las mismas reglas que en la partida: si las ranuras están llenas, quita una primero. Los
            tipos de EC2 y los interruptores (Spot, Multi-AZ) se eligen al colocar la carta y no ocupan ranura:
          </p>
          <div className="workbench-grid">
            {rel.configs.map((cfgId) => {
              const cfgDef = CONFIGS[cfgId]
              const active = sandboxCfg.includes(cfgId)
              const blocked = sandboxBlocker(cardId, sandboxCfg, cfgId)
              return (
                <button
                  key={cfgId}
                  type="button"
                  aria-pressed={active}
                  className={`workbench-btn ${active ? 'is-active' : ''}`}
                  onClick={() => onToggleConfig(cfgId)}
                  disabled={blocked !== null}
                  title={blocked ?? undefined}
                >
                  <span className="workbench-btn-top">
                    <strong>⚙ {cfgDef.name}</strong>
                    <span className="num small">{cfgDef.fixed > 0 ? `+$${cfgDef.fixed}/día` : 'Gratis'}</span>
                  </span>
                  <span className="workbench-btn-tags">
                    {cfgDef.pillar && (
                      <span className={`pillar-tag p-${cfgDef.pillar} on`}>{PILLAR_INFO[cfgDef.pillar].short}</span>
                    )}
                    {cfgDef.onlyNew && <span className="tag-onlynew">Solo al crear</span>}
                    {!usesSlot(cfgId) && <span className="tag-onlynew">Al colocar</span>}
                    {cfgDef.requires && <span className="muted small">Exige {CONFIGS[cfgDef.requires].short}</span>}
                  </span>
                  {blocked && <span className="small muted">{blocked}</span>}
                </button>
              )
            })}
          </div>

          {sandboxCfg.length > 0 && (
            <div className="workbench-active-notes">
              {sandboxCfg.map((cfgId) => {
                const cfgDef = CONFIGS[cfgId]
                return (
                  <div key={cfgId} className="workbench-note">
                    <strong>
                      ⚙ {cfgDef.name}
                      {cfgDef.onlyNew ? ' (Solo al crear el recurso)' : ''}:
                    </strong>{' '}
                    <span>{cfgDef.effect}</span>
                    <p className="workbench-niche small">💡 Dato AWS real: {cfgDef.niche}</p>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      <section className="detail-section">
        <h3>Cómo funciona en el juego y en AWS real</h3>
        <div className="detail-concept-box">
          <p>
            <strong>Efecto en partida:</strong> {effDef.effect}
          </p>
          <p className="muted">
            <strong>Concepto AWS:</strong> {effDef.concept}
          </p>
        </div>
      </section>

      {(rel.requirements.length > 0 || rel.combos.length > 0) && (
        <section className="detail-section">
          <h3>Requisitos y Patrones de Arquitectura (Combos)</h3>
          {rel.requirements.length > 0 && (
            <div className="chips">
              {rel.requirements.map((r) => (
                <span key={r.req} className="chip chip-safe">
                  ✓ Cumple «{r.name}»{r.note ? ` (${r.note})` : ''}
                </span>
              ))}
            </div>
          )}
          {rel.combos.length > 0 && (
            <div className="detail-combos">
              {rel.combos.map((combo) => (
                <div key={combo.comboId} className="detail-combo-card">
                  <div>
                    <span className="chip chip-combo">Patrón {combo.name}</span>{' '}
                    <span className="small muted">{combo.formula}</span>
                    <p className="small">{combo.concept}</p>
                  </div>
                  {combo.partners.length > 0 && (
                    <div className="chips">
                      {combo.partners.map((partnerId) => (
                        <button
                          key={partnerId}
                          type="button"
                          className="btn btn-mini"
                          onClick={() => onJumpToService(partnerId)}
                        >
                          Ir a {CARDS[partnerId].name} →
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {(rel.incidents.length > 0 || rel.conditions.length > 0) && (
        <section className="detail-section">
          <h3>Defensas y Alertas (Dominios Cloud Practitioner)</h3>
          <ul className="incident-list">
            {rel.incidents.map((inc) => {
              const label =
                inc.role === 'defensa'
                  ? '🛡 Defiende:'
                  : inc.role === 'atenua'
                    ? '◐ Reduce el daño de:'
                    : '👁 Anticipa en pronóstico:'
              return (
                <li key={`${inc.role}-${inc.id}`} className={inc.role === 'atenua' ? 'is-no_aplica' : 'is-defendido'}>
                  <div className="incident-head">
                    <strong>
                      {label} {inc.name}
                    </strong>
                    <TryConfigButton
                      cfg={inc.viaConfig}
                      active={sandboxCfg}
                      blocked={inc.viaConfig ? sandboxBlocker(cardId, sandboxCfg, inc.viaConfig) : null}
                      onToggle={onToggleConfig}
                    />
                    {inc.ficcion && <span className="tag-ficcion">Ficción</span>}
                    <span className="incident-domain">{inc.domainName}</span>
                  </div>
                  {inc.note && <span className="small muted">{inc.note}</span>}
                </li>
              )
            })}
            {rel.conditions.map((cond) => (
              <li key={`cond-${cond.id}`} className="is-defendido">
                <div className="incident-head">
                  <strong>⚖ Contrarresta condición del cliente: {cond.name}</strong>
                  <TryConfigButton
                    cfg={cond.viaConfig}
                    active={sandboxCfg}
                    blocked={cond.viaConfig ? sandboxBlocker(cardId, sandboxCfg, cond.viaConfig) : null}
                    onToggle={onToggleConfig}
                  />
                </div>
                {cond.note && <span className="small muted">{cond.note}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** Botón «con ⚙ X» que carga en la Mesa la configuración que activa una defensa. */
function TryConfigButton({
  cfg,
  active,
  blocked,
  onToggle,
}: {
  cfg: ConfigId | undefined
  active: readonly ConfigId[]
  blocked: string | null
  onToggle: (cfg: ConfigId) => void
}) {
  if (!cfg) return null
  const on = active.includes(cfg)
  return (
    <button
      type="button"
      className="btn btn-mini"
      onClick={() => {
        if (!on) onToggle(cfg)
      }}
      disabled={!on && blocked !== null}
      title={on ? 'Ya está en la mesa' : (blocked ?? 'Probar esta configuración en la mesa')}
    >
      con ⚙ {CONFIGS[cfg].name}
    </button>
  )
}

function TeamDetail({
  teamId,
  hired,
  hasActiveRun,
}: {
  teamId: TeamId
  hired: boolean
  hasActiveRun: boolean
}) {
  const def = TEAM[teamId]
  const group = groupOfTeam(teamId)
  const prices = BALANCE.actPriceMult.map((_, idx) => ({
    act: idx + 1,
    cost: priceForAct(idx + 1, def.price),
    sell: teamSellValueForAct(idx + 1, teamId),
  }))

  return (
    <div className="detail-stack">
      <div className="detail-badges">
        <span className="chip detail-layer-chip layer-integracion">El Equipo</span>
        <span className="chip chip-alt">{group.name}</span>
        <span className="chip">{RARITY_NAME[def.rarity]}</span>
        {hasActiveRun && hired && <span className="chip chip-safe">Contratado en tu equipo ✓</span>}
      </div>

      <h2 className="px-title detail-title">{def.name}</h2>
      <p className="gold">«{def.flavor.replace(/^«|»$/g, '')}»</p>

      <section className="detail-section">
        <h3>Poder pasivo de guardia</h3>
        <div className="detail-concept-box">
          <p>
            <strong>Efecto global:</strong> {def.effect}
          </p>
          <p className="muted">
            <strong>Especialidad en el equipo:</strong> {group.role}
          </p>
        </div>
      </section>

      <section className="detail-section">
        <h3>Costo de contratación por acto</h3>
        <div className="chips">
          {prices.map((p) => (
            <span key={p.act} className="chip">
              Acto {p.act}: <strong className="num gold">{fmtMoney(p.cost)}</strong> (despido +{fmtMoney(p.sell)})
            </span>
          ))}
        </div>
      </section>
    </div>
  )
}

function DebtDetail({
  cardId,
  ownedCount,
  hasActiveRun,
}: {
  cardId: CardId
  ownedCount: number
  hasActiveRun: boolean
}) {
  const def = CARDS[cardId]
  const guide = DEBT_GUIDES.find((d) => d.id === cardId) ?? DEBT_GUIDES[0]!

  return (
    <div className="detail-stack">
      <div className="detail-badges">
        <span className="chip chip-risk">Deuda Técnica</span>
        <span className="chip">{guide.specialty}</span>
        {hasActiveRun && (
          <span className={`chip ${ownedCount > 0 ? 'chip-risk' : 'chip-safe'}`}>
            {ownedCount > 0 ? `Tienes ×${ownedCount} en tu mazo` : 'Tu mazo está limpio ✓'}
          </span>
        )}
      </div>

      <h2 className="px-title detail-title">{def.name}</h2>
      <p className="muted">{def.concept}</p>

      <section className="detail-section">
        <h3>¿Por qué entra a tu mazo?</h3>
        <div className="detail-concept-box">
          <p>{guide.cause}</p>
        </div>
      </section>

      <section className="detail-section">
        <h3>Impacto durante el contrato</h3>
        <div className="debt-box">
          <p>{guide.penalty}</p>
        </div>
      </section>

      <section className="detail-section">
        <h3>Cómo limpiarla y cómo prevenirla</h3>
        <div className="detail-concept-box">
          <p>
            <strong>Eliminación:</strong> {guide.cleanup}
          </p>
          <p className="pos">
            <strong>Prevención arquitectónica:</strong> {guide.prevention}
          </p>
        </div>
      </section>
    </div>
  )
}
