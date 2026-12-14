import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import {
  LANE_GUIDE,
  TECH_META,
  currentFreshTechs,
  requiredTechsForNode,
  sandboxNotes,
  serviceBookStatus,
  serviceSizes,
  techNameList,
  techStats,
  visibleServiceOptions,
} from '../../content/catalog.ts'
import { AWS_FACTS } from '../../content/awsFacts.ts'
import { EVENTS } from '../../content/events.ts'
import { LEVELS } from '../../content/levels.ts'
import { LANES, SERVICES, TECH } from '../../content/services.ts'
import type {
  CampaignState,
  Lane,
  Node,
  OptionId,
  ServiceId,
  TechId,
  Zone,
} from '../../engine/types.ts'
import { useGame, type BookFocus } from '../../store/game.ts'
import { BookCard3D, ServiceBookCard } from '../components/BookCard3D.tsx'
import { Sprite } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

type BookPage = 'todas' | Lane
type StatusFilter = 'todas' | 'aprendidas' | 'tienda'

const BOOK_PAGES: { id: BookPage; label: string }[] = [
  { id: 'todas', label: 'Índice' },
  ...LANES.map((l) => ({ id: l.id as BookPage, label: l.name })),
]

const ALL_SERVICES = Object.keys(SERVICES) as ServiceId[]

/** Pantalla completa del Libro de Arquitecturas: tomo abierto a doble página + Visualizador 3D. */
export function BookScreen({ campaign }: { campaign: CampaignState }) {
  const { bookFocus, setBookFocus, focusInShop, setMapView } = useGame()
  const [page, setPage] = useState<BookPage>('todas')
  const [filter, setFilter] = useState<StatusFilter>('todas')

  const fresh = useMemo(() => currentFreshTechs(campaign), [campaign])
  const infos = useMemo(
    () =>
      ALL_SERVICES.map((s) => ({
        ...serviceBookStatus(campaign, s),
        lane: SERVICES[s].lane,
      })),
    [campaign],
  )

  const discovered = useMemo(() => infos.filter((i) => i.status !== 'oculta'), [infos])
  const ownedCount = infos.filter((i) => i.status === 'aprendida').length
  const shopCount = infos.filter((i) => i.status === 'tienda').length
  const hiddenCount = infos.filter((i) => i.status === 'oculta').length

  const pageIndex = BOOK_PAGES.findIndex((p) => p.id === page)
  const turnPage = (dir: -1 | 1) => {
    const next = (pageIndex + dir + BOOK_PAGES.length) % BOOK_PAGES.length
    const target = BOOK_PAGES[next]
    if (target) setPage(target.id)
  }

  const pageItems = useMemo(() => {
    const inPage = page === 'todas' ? infos : infos.filter((i) => i.lane === page)
    if (filter === 'aprendidas') return inPage.filter((i) => i.status === 'aprendida')
    if (filter === 'tienda') return inPage.filter((i) => i.status === 'tienda')
    return inPage
  }, [infos, page, filter])

  const guide = page === 'todas' ? null : LANE_GUIDE[page]

  return (
    <div className="book-screen">
      <div className="book-desk">
        <div className="book-tome" role="region" aria-label="Libro de cartas de CuyOps">
          <div className="book-pages">
            {/* Página izquierda: Cuy Bibliotecario, capítulo actual y progreso */}
            <section className="book-page book-page-left">
              <div className="book-page-top">
                <span className="book-folio num">PÁG. {pageIndex * 2 + 1} · TOMO CUYOPS</span>
                <button
                  type="button"
                  className="btn btn-mini btn-ghost"
                  onClick={() => setMapView('mapa')}
                >
                  ← Mapa
                </button>
              </div>

              <div className="book-librarian">
                <Sprite
                  name="cuy-bibliotecario"
                  fallback="cuy-normal"
                  size={92}
                  alt="Cuy Bibliotecario"
                  className="bob"
                />
                <div>
                  <h1 className="px-title book-chapter-title">
                    {guide ? guide.title : 'Manual de Cartas'}
                  </h1>
                  <p className="book-subtitle">
                    {guide ? guide.subtitle : 'Servicios descubiertos en tu consultora'}
                  </p>
                </div>
              </div>

              <p className="book-lore">
                {guide
                  ? guide.role
                  : 'Aquí se registran los servicios AWS que ya dominas y los que llegaron a la Tienda. Pulsa cualquier carta descubierta para girarla en 3D y probar sus opciones.'}
              </p>

              <div className="book-collection">
                <div className="book-collection-head">
                  <span className="stat-label">Colección descubierta</span>
                  <span className="num">
                    {discovered.length} / {ALL_SERVICES.length}
                  </span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${(discovered.length / ALL_SERVICES.length) * 100}%` }}
                  />
                </div>
                <div className="book-counters small">
                  <span>
                    Aprendidas: <strong className="num pos">{ownedCount}</strong>
                  </span>
                  <span>
                    En tienda: <strong className="num gold">{shopCount}</strong>
                  </span>
                  <span>
                    Ocultas: <strong className="num muted">{hiddenCount}</strong>
                  </span>
                </div>
              </div>

              <div className="book-filters" role="group" aria-label="Filtrar cartas del libro">
                <button
                  type="button"
                  className={`btn btn-mini ${filter === 'todas' ? 'btn-primary' : ''}`}
                  onClick={() => setFilter('todas')}
                >
                  Todas
                </button>
                <button
                  type="button"
                  className={`btn btn-mini ${filter === 'aprendidas' ? 'btn-primary' : ''}`}
                  onClick={() => setFilter('aprendidas')}
                >
                  Aprendidas ({ownedCount})
                </button>
                <button
                  type="button"
                  className={`btn btn-mini ${filter === 'tienda' ? 'btn-primary' : ''}`}
                  onClick={() => setFilter('tienda')}
                >
                  En tienda ({shopCount})
                </button>
              </div>

              <div className="book-turn-bar">
                <button type="button" className="btn btn-small" onClick={() => turnPage(-1)}>
                  ◀ Anterior
                </button>
                <span className="num muted">
                  {pageIndex + 1} / {BOOK_PAGES.length}
                </span>
                <button type="button" className="btn btn-small" onClick={() => turnPage(1)}>
                  Siguiente ▶
                </button>
              </div>
            </section>

            <div className="book-spine" aria-hidden="true" />

            {/* Página derecha: ranuras de cartas */}
            <section className="book-page book-page-right">
              <div className="book-page-top">
                <span className="book-folio num">
                  PÁG. {pageIndex * 2 + 2} ·{' '}
                  {guide ? guide.title.toUpperCase() : 'TODAS LAS ESPECIALIDADES'}
                </span>
                <span className="small muted">Pulsa una carta para abrir el visor 3D</span>
              </div>

              {pageItems.length === 0 ? (
                <div className="book-empty">
                  <p>No hay cartas en esta sección con el filtro actual.</p>
                  <button
                    type="button"
                    className="btn btn-small"
                    onClick={() => setFilter('todas')}
                  >
                    Ver todas las ranuras
                  </button>
                </div>
              ) : (
                <div
                  className={`book-slots ${page === 'todas' ? 'is-index-grid' : 'is-lane-grid'}`}
                >
                  {pageItems.map((info) => (
                    <ServiceBookCard
                      key={info.service}
                      service={info.service}
                      status={info.status}
                      marketUpgradesCount={info.marketUpgrades.length}
                      isNew={fresh.includes(SERVICES[info.service].tech)}
                      onClick={
                        info.status === 'oculta'
                          ? undefined
                          : () => setBookFocus({ service: info.service })
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Marcapáginas laterales por especialidad */}
          <nav className="book-bookmarks" aria-label="Especialidades del libro">
            {BOOK_PAGES.map((b) => {
              const laneClass = b.id === 'todas' ? 'bm-all' : `lane-${b.id}`
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`book-bookmark ${laneClass} ${page === b.id ? 'is-active' : ''}`}
                  onClick={() => setPage(b.id)}
                  aria-current={page === b.id ? 'page' : undefined}
                >
                  {b.label}
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Visualizador 3D a pantalla completa */}
      <AnimatePresence>
        {bookFocus && (
          <BookShowcase3D
            key={`${bookFocus.service}-${bookFocus.previewTech ?? 'base'}`}
            campaign={campaign}
            focus={bookFocus}
            discovered={discovered.map((d) => d.service)}
            onSelect={(service) => setBookFocus({ service })}
            onClose={() => setBookFocus(null)}
            onGoShop={focusInShop}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

interface ShowcaseProps {
  campaign: CampaignState
  focus: BookFocus
  discovered: ServiceId[]
  onSelect: (service: ServiceId) => void
  onClose: () => void
  onGoShop: (tech: TechId) => void
}

function BookShowcase3D({
  campaign,
  focus,
  discovered,
  onSelect,
  onClose,
  onGoShop,
}: ShowcaseProps) {
  const { service, previewTech } = focus
  const def = SERVICES[service]
  const info = serviceBookStatus(campaign, service)
  const sizes = serviceSizes(service)
  const options = visibleServiceOptions(campaign, service)
  const meta = previewTech ? TECH_META[previewTech] : null

  const defaultSize = sizes ? Object.keys(sizes)[0] : undefined
  const initialSize = meta?.service === service && meta.previewSize ? meta.previewSize : defaultSize
  const initialOpts: OptionId[] =
    meta?.service === service && meta.previewOpt ? [meta.previewOpt] : []

  const [size, setSize] = useState<string | undefined>(initialSize)
  const [zone, setZone] = useState<Zone>('a')
  const [opts, setOpts] = useState<OptionId[]>(initialOpts)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const previewNode: Node = {
    uid: `preview-${service}`,
    service,
    opts,
    ...(size ? { size: size as Node['size'] } : {}),
    ...(service === 'ec2' && !opts.includes('asg') ? { zone } : {}),
  }

  const required = requiredTechsForNode(campaign, previewNode)
  const facts = AWS_FACTS[service]
  const notes = sandboxNotes(previewNode)
  const idx = discovered.indexOf(service)
  const stepService = (dir: -1 | 1) => {
    if (discovered.length <= 1) return
    const next = discovered[(idx + dir + discovered.length) % discovered.length]
    if (next) onSelect(next)
  }

  const toggleOpt = (opt: OptionId) => {
    setOpts((prev) => (prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]))
  }

  const pickSize = (nextSize: string) => {
    setSize(nextSize)
  }

  const pickZone = (nextZone: Zone) => {
    setZone(nextZone)
  }

  const showZone = service === 'ec2' && !opts.includes('asg')
  const cardStatus: 'aprendida' | 'tienda' = info.status === 'aprendida' ? 'aprendida' : 'tienda'

  return (
    <motion.div
      className="book-showcase-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={`Visualizador 3D de ${def.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="book-showcase-shell px-panel"
        initial={{ scale: 0.94, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, y: 12 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
      >
        <header className="showcase-topbar">
          <button type="button" className="btn btn-small" onClick={onClose}>
            ← Volver al libro
          </button>
          <div className="showcase-nav">
            {discovered.length > 1 && (
              <>
                <button
                  type="button"
                  className="btn btn-mini"
                  onClick={() => stepService(-1)}
                  aria-label="Servicio anterior"
                >
                  ◀
                </button>
                <span className="num muted">
                  {idx + 1} / {discovered.length}
                </span>
                <button
                  type="button"
                  className="btn btn-mini"
                  onClick={() => stepService(1)}
                  aria-label="Siguiente servicio"
                >
                  ▶
                </button>
              </>
            )}
          </div>
        </header>

        <div className="showcase-body">
          <div className="showcase-stage">
            <BookCard3D node={previewNode} status={cardStatus} />
          </div>

          <div className="showcase-detail">
            <div className="showcase-detail-head">
              <div>
                <h2 className="px-title">{def.name}</h2>
                <p className="showcase-desc">{def.desc}</p>
              </div>
              {cardStatus === 'aprendida' ? (
                <span className="book-card-state state-owned">Aprendido</span>
              ) : (
                <span className="book-card-state state-shop">
                  En la tienda · {fmtMoney(TECH[def.tech].price)}
                </span>
              )}
            </div>

            {required.length > 0 && (
              <button
                type="button"
                className="btn btn-primary showcase-cta"
                onClick={() => {
                  const first = required[0]
                  if (first) onGoShop(first)
                }}
              >
                Comprar {techNameList(required)} en la Tienda →
              </button>
            )}

            <section className="resp-grid" aria-label="Quién se encarga de qué">
              <div>
                <h3>AWS se encarga de</h3>
                <ul>
                  {facts.aws.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>Tú te encargas de</h3>
                <ul>
                  {facts.you.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="workbench" aria-label="Mesa de pruebas">
              <div className="panel-title">Configuraciones</div>
              <p className="small muted wb-intro">
                Elige una para verla en la carta. Las que no tienes muestran su precio.
              </p>

              {sizes && (
                <div className="wb-group">
                  <h3>{service === 's3' ? 'Clase de almacenamiento' : 'Tamaño'}</h3>
                  <div className="wb-list">
                    {Object.entries(sizes).map(([id, s]) => {
                      const owned = campaign.owned.includes(s.tech)
                      const visible = owned || campaign.market.includes(s.tech)
                      if (!visible) return null
                      const stats = techStats(s.tech)
                      return (
                        <div key={id} className="wb-row">
                          <button
                            type="button"
                            className={`choice wb-choice ${size === id ? 'is-on' : ''}`}
                            onClick={() => pickSize(id)}
                            aria-pressed={size === id}
                          >
                            <b>{s.label}</b>
                            <span>{s.desc}</span>
                            <span className="wb-meta">
                              <span className="num">{stats.summary}</span>
                              {!owned && (
                                <span className="wb-shop-pill">
                                  En tienda · {fmtMoney(TECH[s.tech].price)}
                                </span>
                              )}
                            </span>
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {showZone && (
                <div className="wb-group">
                  <h3>Zona de disponibilidad</h3>
                  <div className="zone-pick" role="radiogroup" aria-label="Zona de prueba">
                    {(['a', 'b'] as Zone[]).map((z) => (
                      <button
                        key={z}
                        type="button"
                        role="radio"
                        aria-checked={zone === z}
                        className={`choice choice-zone ${zone === z ? 'is-on' : ''}`}
                        onClick={() => pickZone(z)}
                      >
                        <b>Zona {z.toUpperCase()}</b>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {options.length > 0 && (
                <div className="wb-group">
                  <h3>Opciones</h3>
                  <div className="wb-list">
                    {options.map((o) => {
                      const owned = campaign.owned.includes(o.tech)
                      const active = opts.includes(o.id)
                      const stats = techStats(o.tech)
                      return (
                        <div key={o.id} className="wb-row">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={active}
                            className={`choice wb-choice ${active ? 'is-on' : ''}`}
                            onClick={() => toggleOpt(o.id)}
                          >
                            <b>
                              {active ? '☑' : '☐'} {o.name}
                            </b>
                            <span>{o.desc}</span>
                            <span className="wb-meta">
                              <span className="num">{stats.summary}</span>
                              {!owned && (
                                <span className="wb-shop-pill">
                                  En tienda · {fmtMoney(TECH[o.tech].price)}
                                </span>
                              )}
                            </span>
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {!sizes && !showZone && options.length === 0 && (
                <p className="small muted">
                  Este servicio funciona con su configuración directa sin variantes adicionales.
                </p>
              )}

              {notes.length > 0 && (
                <ul className="wb-notes">
                  {notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              )}

              <ServiceHistory campaign={campaign} service={service} />

              {info.hiddenUpgradesCount > 0 && (
                <p className="small muted wb-hidden-hint">
                  +{info.hiddenUpgradesCount} mejora{info.hiddenUpgradesCount > 1 ? 's' : ''} de{' '}
                  {def.name} aún por descubrir en próximos clientes.
                </p>
              )}
            </section>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Clientes donde usaste el servicio y las sorpresas que viviste con él en el tablero. */
function ServiceHistory({ campaign, service }: { campaign: CampaignState; service: ServiceId }) {
  const levels = LEVELS.filter((l) => campaign.used?.[l.id]?.includes(service))
  return (
    <div className="wb-group service-history">
      <h3>Tu historial</h3>
      {levels.length === 0 ? (
        <p className="small muted">
          Todavía no completaste un cliente con este servicio en el tablero.
        </p>
      ) : (
        <ul className="history-list">
          {levels.map((l) => {
            const events = [
              ...new Map(
                campaign.log.filter((e) => e.level === l.id).map((e) => [e.id, e] as const),
              ).values(),
            ]
            return (
              <li key={l.id}>
                <span className="history-client">
                  <strong>
                    {l.emoji} {l.client}
                  </strong>{' '}
                  <span className="gold">{'★'.repeat(campaign.stars[l.id] ?? 0)}</span>
                </span>
                {events.map((e) => (
                  <span key={e.id} className={`history-event is-${e.outcome}`}>
                    {e.outcome === 'defendido' ? 'Resistió' : 'Sufrió'}: {EVENTS[e.id].name}.{' '}
                    {EVENTS[e.id].lesson}
                  </span>
                ))}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
