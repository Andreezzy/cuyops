import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { apiEnabled, saveRun, type SaveRunResult } from '../../api/client.ts'
import { BALANCE } from '../../content/balance.ts'
import { techParentService } from '../../content/catalog.ts'
import { EVENTS } from '../../content/events.ts'
import { FREE_SCORE } from '../../content/libre.ts'
import { LEVELS, type LevelDef } from '../../content/levels.ts'
import { LANES, SERVICES, TECH } from '../../content/services.ts'
import {
  aftershockWarning,
  buyBlocker,
  forecast,
  levelOf,
  previewCost,
  savingsBonus,
  specBlocker,
} from '../../engine/campaign.ts'
import { tierFor } from '../../engine/generador.ts'
import { peakPerHour } from '../../engine/sim.ts'
import type { CampaignState, LevelPlay, Node, ServiceId, TechId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { useSession } from '../../store/session.ts'
import { NodeCard, ServiceButton, TechItem } from '../components/Cards.tsx'
import { DayReport } from '../components/DayReport.tsx'
import { LeaderboardDialog } from '../components/OnlineDialogs.tsx'
import { PlacePanel } from '../components/PlacePanel.tsx'
import { AnimatedNumber } from '../components/AnimatedNumber.tsx'
import { Sprite } from '../components/Sprite.tsx'
import { STATE_INFO, fmtInt, fmtMoney, nodeLane } from '../format.ts'
import { focusOnMount } from '../focus.ts'

type Editing = { service: ServiceId; node?: Node } | null

export function LevelScreen({ campaign, play }: { campaign: CampaignState; play: LevelPlay }) {
  const level = levelOf(play)
  const { report, briefOpen } = useGame()
  const game = useGame()
  const [editing, setEditing] = useState<Editing>(null)
  const ended = play.status !== 'jugando'

  return (
    <div className="level-screen">
      <ClientPanel level={level} play={play} onBrief={game.openBrief} onRun={game.runDay} />
      <BoardView
        play={play}
        onEdit={(node) => !ended && setEditing({ service: node.service, node })}
      />
      <aside className="px-panel side-col">
        <section className="catalog">
          <div className="panel-title">Tu catálogo</div>
          <div className="service-list">
            {(Object.keys(SERVICES) as ServiceId[])
              .filter((s) => campaign.owned.includes(SERVICES[s].tech))
              .map((s) => (
                <ServiceButton
                  key={s}
                  service={s}
                  onClick={() => setEditing({ service: s })}
                  disabledReason={
                    ended
                      ? 'El encargo terminó.'
                      : specBlocker(campaign, {
                          service: s,
                          opts: [],
                          ...(s === 'ec2' ? { size: 'small' } : {}),
                        })
                  }
                />
              ))}
          </div>
        </section>
        <Market campaign={campaign} level={level} />
      </aside>

      <AnimatePresence>
        {editing && (
          <PlacePanel
            key={`${editing.service}-${editing.node?.uid ?? 'nueva'}`}
            campaign={campaign}
            service={editing.service}
            {...(editing.node ? { editing: editing.node } : {})}
            onClose={() => setEditing(null)}
            onConfirm={(spec) => {
              if (editing.node) game.update(editing.node.uid, spec)
              else game.place(spec)
              setEditing(null)
            }}
            {...(editing.node
              ? {
                  onRemove: () => {
                    if (editing.node) game.remove(editing.node.uid)
                    setEditing(null)
                  },
                }
              : {})}
            onReplace={
              editing.node && play.broken.includes(editing.node.uid)
                ? () => {
                    if (editing.node) game.replace(editing.node.uid)
                    setEditing(null)
                  }
                : undefined
            }
          />
        )}
      </AnimatePresence>
      {briefOpen && <Brief level={level} campaign={campaign} onClose={game.closeBrief} />}
      {report && (
        <DayReport
          day={report}
          ended={ended}
          onClose={game.closeReport}
          onReplace={
            !ended && play.broken[0]
              ? () => play.broken[0] && game.replace(play.broken[0])
              : undefined
          }
        />
      )}
      {!report && ended && <LevelResult level={level} play={play} campaign={campaign} />}
    </div>
  )
}

function ClientPanel({
  level,
  play,
  onBrief,
  onRun,
}: {
  level: LevelDef
  play: LevelPlay
  onBrief: () => void
  onRun: () => void
}) {
  const nextDay = play.days.length
  const visits = forecast(play)
  const peak = peakPerHour(level, nextDay)
  const cost = previewCost(play)
  const known = level.known?.find((k) => k.day === nextDay)
  const risk = aftershockWarning(play)
  const hasAsg = play.board.some((n) => n.opts.includes('asg'))
  return (
    <aside className="px-panel client-panel">
      <div className="client-head">
        <span className="client-emoji" aria-hidden="true">
          {level.emoji}
        </span>
        <div>
          <h2>{level.client}</h2>
          <span className="muted small">{level.kind}</span>
        </div>
      </div>
      <button type="button" className="btn btn-mini" onClick={onBrief}>
        Ver encargo
      </button>

      <div className="progress-block">
        <span className="stat-label">Avance</span>
        <div className="progress-bar">
          <motion.div className="progress-fill" animate={{ width: `${play.progress}%` }} />
        </div>
        <span className="num">{play.progress} %</span>
      </div>
      <div className="day-dots" aria-label="Días">
        {Array.from({ length: BALANCE.maxDays }, (_, i) => {
          const d = play.days[i]
          return (
            <span
              key={i}
              className={`day-dot ${d ? `state-${d.state}` : ''} ${i === nextDay && play.status === 'jugando' ? 'is-next' : ''}`}
              title={d ? `Día ${i + 1}: ${STATE_INFO[d.state].label}` : `Día ${i + 1}`}
            >
              {i + 1}
            </span>
          )
        })}
      </div>
      <p className="small muted">
        Llega a 100 % en {BALANCE.maxDays} días o menos. En {BALANCE.stars.tres} días: ★★★.
      </p>

      {play.status === 'jugando' && (
        <section className="forecast">
          <h3>Pronóstico del día {nextDay + 1}</h3>
          <p>
            <span className="num big-num">{fmtInt(visits)}</span> visitas
          </p>
          <p className="small">
            Pico de noche: ≈ <span className="num">{fmtInt(peak * (known?.nightMult ?? 1))}</span>{' '}
            visitas por hora. Cada visita hace consultas a la base de datos.
          </p>
          {known && <p className="forecast-note small">Aviso: {known.text}</p>}
          {risk && <p className="forecast-note small">Riesgo: {risk}</p>}
        </section>
      )}

      <section className="budget">
        <h3>Presupuesto del cliente</h3>
        <p>
          <span className={`num big-num ${cost > level.budget ? 'neg' : ''}`}>
            {fmtMoney(cost)}
          </span>
          <span className="muted"> de {fmtMoney(level.budget)} por día</span>
        </p>
        {hasAsg && (
          <p className="small muted">
            Con Auto Scaling, el costo es una estimación con el tráfico del pronóstico.
          </p>
        )}
        <p className="small muted">
          Te paga {fmtMoney(level.pay)} al terminar. Bono: en cada día verde, lo que la factura
          quede por debajo del presupuesto. Si la pasa en más de un 30 %, el día es rojo.
        </p>
      </section>

      {play.status === 'jugando' && (
        <div className="run-dock">
          <button type="button" className="btn btn-primary btn-big btn-run" onClick={onRun}>
            ▶ Día {nextDay + 1}
          </button>
        </div>
      )}
    </aside>
  )
}

function BoardView({ play, onEdit }: { play: LevelPlay; onEdit: (n: Node) => void }) {
  const card = (n: Node) => (
    <NodeCard key={n.uid} node={n} down={play.broken.includes(n.uid)} onClick={() => onEdit(n)} />
  )
  const byLane = (lane: string) => play.board.filter((n) => nodeLane(n) === lane)
  return (
    <section className="board" aria-label="Arquitectura del cliente">
      {LANES.map((lane) => {
        const nodes = byLane(lane.id)
        if (lane.id === 'computo') {
          const asg = nodes.filter((n) => n.opts.includes('asg'))
          const fixed = nodes.filter((n) => !n.opts.includes('asg'))
          return (
            <div key={lane.id} className={`lane lane-${lane.id}`}>
              <span className="lane-name">{lane.name}</span>
              <div className="lane-zones">
                {(['a', 'b'] as const).map((z) => (
                  <div key={z} className="zone">
                    <span className="zone-name">Zona {z.toUpperCase()}</span>
                    <div className="lane-cards">
                      <AnimatePresence>
                        {fixed.filter((n) => (n.zone ?? 'a') === z).map((n) => card(n))}
                      </AnimatePresence>
                    </div>
                  </div>
                ))}
                {asg.length > 0 && (
                  <div className="zone zone-asg">
                    <span className="zone-name">Auto Scaling · zonas A y B</span>
                    <div className="lane-cards">{asg.map((n) => card(n))}</div>
                  </div>
                )}
              </div>
            </div>
          )
        }
        return (
          <div key={lane.id} className={`lane lane-${lane.id}`}>
            <span className="lane-name">{lane.name}</span>
            <div className="lane-cards">
              <AnimatePresence>{nodes.map((n) => card(n))}</AnimatePresence>
              {nodes.length === 0 && <span className="lane-empty">Vacío</span>}
            </div>
          </div>
        )
      })}
    </section>
  )
}

/** Grupos del mercado: los servicios nuevos y las mejoras (tamaños y opciones) de cada servicio. */
function marketGroups(items: TechId[]) {
  const groups: { key: string; title: string; parent: ServiceId | null; items: TechId[] }[] = []
  const add = (key: string, title: string, parent: ServiceId | null, t: TechId) => {
    const g = groups.find((x) => x.key === key)
    if (g) g.items.push(t)
    else groups.push({ key, title, parent, items: [t] })
  }
  for (const t of items) {
    const service = techParentService(t)
    if (SERVICES[service].tech === t) add('servicios', 'Servicios', null, t)
    else add(service, `Mejoras de ${SERVICES[service].name}`, service, t)
  }
  const order = ['servicios', ...Object.keys(SERVICES)]
  return groups.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
}

/** Nombre dentro de su grupo: sin el servicio delante ni «(opción de …)». */
function shortName(t: TechId): string {
  const parent = SERVICES[techParentService(t)].name
  return TECH[t].name.replace(/ \(opción de [^)]+\)$/, '').replace(new RegExp(`^${parent} `), '')
}

/** Hasta esta cantidad de cosas a la venta, las filas del mercado van abiertas. */
const MARKET_OPEN_MAX = 3

function Market({ campaign, level }: { campaign: CampaignState; level: LevelDef }) {
  const buy = useGame((s) => s.buy)
  const fresh: TechId[] = [...level.unlocks, ...level.decoys]
  // Las mejoras (tamaños y opciones) de un servicio aparecen recién cuando lo aprendiste.
  const items = campaign.market
    .filter((t) => !campaign.owned.includes(t))
    .filter((t) => {
      const parent = SERVICES[techParentService(t)].tech
      return parent === t || campaign.owned.includes(parent)
    })
    .sort(
      (a, b) =>
        Number(fresh.includes(b)) - Number(fresh.includes(a)) ||
        TECH[a].price - TECH[b].price ||
        TECH[a].name.localeCompare(TECH[b].name),
    )
  const groups = marketGroups(items)
  const [tab, setTab] = useState<string | null>(null)
  // Filas abiertas (pueden ser varias a la vez).
  const [open, setOpen] = useState<TechId[]>([])
  const toggle = (t: TechId) =>
    setOpen((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))
  // La pestaña elegida, o la del primer «Nuevo», o la primera; si se vació, la primera.
  const firstFresh = groups.find((g) => g.items.some((t) => fresh.includes(t)))
  const active = groups.find((g) => g.key === tab) ?? firstFresh ?? groups[0]
  const allOpen = items.length <= MARKET_OPEN_MAX

  return (
    <section className="market">
      <div className="panel-title">Mercado</div>
      <p className="small muted">
        Tienes <span className="num gold">{fmtMoney(campaign.money)}</span>. Lo que aprendes queda
        para siempre.
      </p>
      {!active ? (
        <p className="small muted">No hay nada nuevo por ahora.</p>
      ) : allOpen ? (
        // Pocas cosas a la venta: todos los grupos seguidos, abiertos y sin pestañas.
        groups.map((g) => (
          <MarketPanel
            key={g.key}
            group={g}
            campaign={campaign}
            fresh={fresh}
            allOpen
            open={open}
            toggle={toggle}
            onBuy={buy}
            labelledBy={undefined}
          />
        ))
      ) : (
        <>
          {groups.length > 1 && (
            <div className="market-tabs" role="tablist" aria-label="Grupos del mercado">
              {groups.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  role="tab"
                  id={`market-tab-${g.key}`}
                  aria-selected={g.key === active.key}
                  aria-controls="market-panel"
                  className={`market-tab ${g.key === active.key ? 'is-active' : ''}`}
                  onClick={() => setTab(g.key)}
                >
                  {g.parent ? SERVICES[g.parent].name : g.title}
                  <span className="market-tab-count num">{g.items.length}</span>
                  {g.items.some((t) => fresh.includes(t)) && (
                    <span className="market-tab-dot" aria-label="con novedades" />
                  )}
                </button>
              ))}
            </div>
          )}
          <MarketPanel
            key={active.key}
            group={active}
            campaign={campaign}
            fresh={fresh}
            allOpen={allOpen}
            open={open}
            toggle={toggle}
            onBuy={buy}
            labelledBy={groups.length > 1 ? `market-tab-${active.key}` : undefined}
          />
        </>
      )}
    </section>
  )
}

function MarketPanel({
  group,
  campaign,
  fresh,
  allOpen,
  open,
  toggle,
  onBuy,
  labelledBy,
}: {
  group: ReturnType<typeof marketGroups>[number]
  campaign: CampaignState
  fresh: TechId[]
  allOpen: boolean
  open: TechId[]
  toggle: (t: TechId) => void
  onBuy: (t: TechId) => void
  labelledBy: string | undefined
}) {
  const missing = group.parent && !campaign.owned.includes(SERVICES[group.parent].tech)
  return (
    <div
      className="market-group"
      {...(labelledBy
        ? { id: 'market-panel', role: 'tabpanel', 'aria-labelledby': labelledBy }
        : {})}
    >
      {(group.parent || !labelledBy) && (
        <h4 className="market-group-title">
          {group.parent ? `Tamaños y opciones de ${SERVICES[group.parent].name}` : group.title}
          {missing && group.parent && (
            <span className="muted"> · requiere {SERVICES[group.parent].name}</span>
          )}
        </h4>
      )}
      <div className="tech-list">
        {group.items.map((t) => (
          <TechItem
            key={t}
            tech={t}
            {...(group.parent ? { label: shortName(t) } : {})}
            parentNoted={!!missing}
            isNew={fresh.includes(t)}
            blocker={buyBlocker(campaign, t)}
            onBuy={() => onBuy(t)}
            expanded={allOpen || open.includes(t)}
            {...(allOpen ? {} : { onToggle: () => toggle(t) })}
          />
        ))}
      </div>
    </div>
  )
}

function Brief({
  level,
  campaign,
  onClose,
}: {
  level: LevelDef
  campaign: CampaignState
  onClose: () => void
}) {
  const fresh = [...level.unlocks, ...level.decoys]
    .filter((t) => !campaign.owned.includes(t))
    .sort((a, b) => TECH[a].name.localeCompare(TECH[b].name))
  const free = !!campaign.free
  const returning = !free && LEVELS.some((l) => l.id < level.id && l.client === level.client)
  return (
    <div className="overlay" role="presentation">
      <motion.div
        className="px-panel brief"
        role="dialog"
        aria-modal="true"
        aria-label={`Encargo de ${level.client}`}
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
      >
        <div className="panel-title">
          {free ? `Modo libre · cliente ${level.id}` : 'Nuevo encargo'}
          {returning ? ' · cliente que vuelve' : ''}
        </div>
        <div className="brief-head">
          <span className="client-emoji big" aria-hidden="true">
            {level.emoji}
          </span>
          <div>
            <h2 className="px-title">{level.client}</h2>
            <span className="muted">{level.kind}</span>
          </div>
        </div>
        <blockquote className="brief-quote">«{level.brief}»</blockquote>
        <div className="brief-terms">
          <span>
            Presupuesto: <strong className="num gold">{fmtMoney(level.budget)}</strong> por día
          </span>
          <span>
            Pago: <strong className="num gold">{fmtMoney(level.pay)}</strong>
          </span>
          <span>
            Plazo: <strong className="num">{BALANCE.maxDays}</strong> días
          </span>
          {free && (
            <span>
              Riesgo:{' '}
              <strong className={`risk-${tierFor(level.id).risk.toLowerCase()}`}>
                {tierFor(level.id).risk}
              </strong>
            </span>
          )}
        </div>
        {fresh.length > 0 && (
          <div className="brief-new">
            <span className="small muted">Llegó al mercado:</span>
            <div className="chips">
              {fresh.map((t) => (
                <span key={t} className={`chip ${campaign.owned.includes(t) ? 'chip-alt' : ''}`}>
                  {TECH[t].name}
                </span>
              ))}
            </div>
          </div>
        )}
        <button
          type="button"
          className="btn btn-primary btn-big"
          onClick={onClose}
          ref={focusOnMount}
        >
          Aceptar el encargo
        </button>
      </motion.div>
    </div>
  )
}

function LevelResult({
  level,
  play,
  campaign,
}: {
  level: LevelDef
  play: LevelPlay
  campaign: CampaignState
}) {
  const { retry, leave, startLevel, openEnd, nextClient } = useGame()
  const won = play.status === 'ganado'
  const free = campaign.free
  const next = LEVELS.find((l) => l.id === level.id + 1)
  const reds = play.days.filter((d) => d.state === 'rojo').length
  const bonus = savingsBonus(level, play.days)
  const lessons = [
    ...new Set(play.days.flatMap((d) => (d.event ? [EVENTS[d.event.id].lesson] : []))),
  ].filter((l) => l !== level.lesson)
  if (free && !won) return <RunOver level={level} play={play} campaign={campaign} />
  const last = free?.clients.at(-1)
  return (
    <div className="overlay" role="presentation">
      <motion.div
        className={`px-panel level-result ${won ? 'is-won' : 'is-lost'}`}
        role="dialog"
        aria-modal="true"
        aria-label={won ? 'Encargo cumplido' : 'El cliente se fue'}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Sprite name={won ? 'cuy-feliz' : 'cuy-panico'} size={88} className="bob" />
        <h2 className="px-title big">{won ? '¡Encargo cumplido!' : 'El cliente se fue'}</h2>
        {won ? (
          <>
            <div className="stars" aria-label={`${play.stars} de 3 estrellas`}>
              {[1, 2, 3].map((i) => (
                <motion.span
                  key={i}
                  className={i <= play.stars ? 'star on' : 'star'}
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    delay: 0.3 + i * 0.25,
                    type: 'spring',
                    stiffness: 400,
                    damping: 14,
                  }}
                >
                  ★
                </motion.span>
              ))}
            </div>
            <p>
              En {play.days.length} días. Ganaste{' '}
              <strong className="num gold">{fmtMoney(play.earned)}</strong>:{' '}
              {[
                play.earned > bonus ? `${fmtMoney(level.pay)} de pago` : '',
                bonus > 0 ? `${fmtMoney(bonus)} de bono por lo que le ahorraste al cliente` : '',
              ]
                .filter(Boolean)
                .join(' y ') || 'nada, porque repetir un cliente paga solo el bono'}
              .
            </p>
            {last && (
              <p className="result-points">
                <strong className="num gold">+{fmtInt(last.points)} puntos</strong>{' '}
                <span className="small muted">
                  ({'★'.repeat(last.stars)} = {fmtInt(last.stars * FREE_SCORE.perStar)} · ahorro{' '}
                  {fmtMoney(last.saved)} = {fmtInt(last.saved * FREE_SCORE.perDollarSaved)})
                </span>
              </p>
            )}
          </>
        ) : (
          <p>
            {reds >= BALANCE.maxRed
              ? `Tuvo ${reds} días malos y se cansó de esperar.`
              : `Pasaron los ${BALANCE.maxDays} días y el encargo quedó en ${play.progress} %.`}{' '}
            Puedes intentarlo de nuevo: la sorpresa puede ser otra.
          </p>
        )}
        <div className="result-lesson">
          <strong>Lo que enseña este cliente</strong>
          <p>{level.lesson}</p>
          {lessons.map((l) => (
            <p key={l} className="small">
              <b>Lección:</b> {l}
            </p>
          ))}
        </div>
        {free ? (
          <div className="result-actions">
            <button
              type="button"
              className="btn btn-primary btn-big"
              onClick={nextClient}
              ref={focusOnMount}
            >
              Siguiente cliente
            </button>
          </div>
        ) : (
          <div className="result-actions">
            {won && !next && (
              <button
                type="button"
                className="btn btn-primary btn-big"
                onClick={() => {
                  leave()
                  openEnd()
                }}
                ref={focusOnMount}
              >
                Ver el resumen de la campaña
              </button>
            )}
            {won && next && (
              <button
                type="button"
                className="btn btn-primary btn-big"
                onClick={() => startLevel(next.id)}
                ref={focusOnMount}
              >
                Siguiente cliente
              </button>
            )}
            {!won && (
              <button
                type="button"
                className="btn btn-primary btn-big"
                onClick={retry}
                ref={focusOnMount}
              >
                Reintentar
              </button>
            )}
            {won && play.stars < 3 && (
              <button type="button" className="btn btn-big" onClick={retry}>
                Repetir por más estrellas
              </button>
            )}
            <button type="button" className="btn btn-big btn-ghost" onClick={leave}>
              Volver al mapa
            </button>
          </div>
        )}
      </motion.div>
    </div>
  )
}

/** Fin de una partida del modo libre: el puntaje, el detalle por cliente y el récord. */
function RunOver({
  level,
  play,
  campaign,
}: {
  level: LevelDef
  play: LevelPlay
  campaign: CampaignState
}) {
  const { newFreeRun, toTitle, freeBest } = useGame()
  const profile = useSession((s) => s.profile)
  const submission = useRunSubmission(campaign)
  const [boardOpen, setBoardOpen] = useState(false)
  const free = campaign.free
  if (!free) return null
  const reds = play.days.filter((d) => d.state === 'rojo').length
  const stars = free.clients.reduce((s, c) => s + c.stars, 0)
  const saved = free.clients.reduce((s, c) => s + c.saved, 0)
  const localRecord = !!freeBest && freeBest.seed === campaign.seed && free.score > 0

  // Una sola línea bajo el puntaje: el récord y, con sesión, el puesto en la tabla de líderes.
  let status
  if (submission === 'sending')
    status = <span className="small muted">Guardando en la tabla de líderes…</span>
  else if (submission === 'error')
    status = <span className="small neg">No se pudo guardar en la tabla de líderes.</span>
  else if (submission !== 'off' && submission.saved)
    status = (
      <>
        <span className="tag-record">¡Nuevo récord!</span>
        <span className="small">Puesto {submission.rank} en la tabla de líderes</span>
      </>
    )
  else if (submission !== 'off' && submission.reason === 'no-supera')
    status = (
      <span className="small muted">
        Tu récord: {fmtInt(submission.best ?? 0)} puntos · puesto {submission.rank} en la tabla
      </span>
    )
  else if (localRecord) status = <span className="tag-record">¡Nuevo récord!</span>
  else if (freeBest)
    status = <span className="small muted">Tu récord: {fmtInt(freeBest.score)} puntos</span>

  return (
    <div className="overlay" role="presentation">
      <motion.div
        className="px-panel level-result run-over is-lost"
        role="dialog"
        aria-modal="true"
        aria-label="Fin de la partida"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Sprite name="cuy-panico" size={72} className="bob" />
        <h2 className="px-title big">Fin de la partida</h2>
        <p>
          {level.client} se fue:{' '}
          {reds >= BALANCE.maxRed
            ? `tuvo ${reds} días malos y se cansó de esperar.`
            : `pasaron los ${BALANCE.maxDays} días y el encargo quedó en ${play.progress} %.`}
        </p>

        <div className="run-score">
          <span className="stat-label">Puntaje</span>
          <AnimatedNumber
            className="num gold run-score-num"
            value={free.score}
            format={(n) => fmtInt(Math.round(n))}
          />
          {status}
          {apiEnabled && !profile && (
            <span className="small muted">
              Inicia sesión antes de tu próxima partida para entrar en la tabla de líderes.
            </span>
          )}
        </div>
        <p className="small">
          Clientes completados: <strong className="num">{free.completed}</strong> · Estrellas:{' '}
          <strong className="num">{stars}</strong> · Ahorro:{' '}
          <strong className="num">{fmtMoney(saved)}</strong>
        </p>

        {free.clients.length > 0 && (
          <table className="bill-table run-table">
            <thead>
              <tr>
                <th scope="col">Cliente</th>
                <th scope="col">Estrellas</th>
                <th scope="col">Ahorro</th>
                <th scope="col">Puntos</th>
              </tr>
            </thead>
            <tbody>
              {free.clients.map((c) => (
                <tr key={c.id}>
                  <th scope="row">
                    {c.id}. {c.emoji} {c.client}
                  </th>
                  <td className="gold">{'★'.repeat(c.stars)}</td>
                  <td className="num">{fmtMoney(c.saved)}</td>
                  <td className="num">{fmtInt(c.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="result-lesson">
          <strong>Lo que enseña este cliente</strong>
          <p>{level.lesson}</p>
        </div>
        <div className="result-actions">
          <button
            type="button"
            className="btn btn-primary btn-big"
            onClick={newFreeRun}
            ref={focusOnMount}
          >
            Nueva partida
          </button>
          {apiEnabled && (
            <button type="button" className="btn btn-big" onClick={() => setBoardOpen(true)}>
              Tabla de líderes
            </button>
          )}
          <button type="button" className="btn btn-big btn-ghost" onClick={toTitle}>
            Volver a la portada
          </button>
        </div>
        {boardOpen && <LeaderboardDialog onClose={() => setBoardOpen(false)} />}
      </motion.div>
    </div>
  )
}

/** Envíos ya hechos en esta sesión (evita enviar dos veces la misma partida). */
const submissions = new Map<string, Promise<SaveRunResult | null>>()

/**
 * Al terminar una partida libre con sesión iniciada, la envía a la tabla de líderes (el servidor la
 * vuelve a jugar antes de guardarla). «off»: sin API o sin sesión.
 */
function useRunSubmission(campaign: CampaignState): SaveRunResult | 'off' | 'sending' | 'error' {
  const profile = useSession((s) => s.profile)
  const [result, setResult] = useState<SaveRunResult | 'sending' | 'error'>('sending')
  const free = campaign.free
  useEffect(() => {
    if (!apiEnabled || !profile || !free) return
    let alive = true
    const key = `${profile.sub}:${campaign.seed}`
    const pending = submissions.get(key) ?? saveRun(campaign.seed, free.actions, free.score)
    submissions.set(key, pending)
    void pending.then((r) => alive && setResult(r ?? 'error'))
    return () => {
      alive = false
    }
  }, [profile, campaign.seed, free])
  if (!apiEnabled || !profile || !free) return 'off'
  return result
}
