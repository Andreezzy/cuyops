// Generador de clientes del modo libre. Puro y determinista: la misma semilla y el mismo número de
// cliente dan siempre el mismo cliente, así una Lambda podría volver a simular la partida.
import { BALANCE } from '../content/balance.ts'
import { EVENTS } from '../content/events.ts'
import {
  AFTERSHOCKS,
  EVENT_GROUP,
  EVENT_HINTS,
  FREE_TRAFFIC,
  KNOWN_EVENTS,
  MARGIN_DECAY,
  RUBROS,
  TIERS,
  type Rubro,
  type Tier,
} from '../content/libre.ts'
import type { LevelDef } from '../content/levels.ts'
import { between, pick, rngFor, shuffle, type Rng } from './rng.ts'
import { STICKY, scheduledEvent, type EventPlan } from './schedule.ts'
import { nodeCost, simulateDay } from './sim.ts'
import type { Ec2Size, EventId, Node, OptionId, RdsSize, ServiceId } from './types.ts'

export function tierFor(n: number): Tier {
  return [...TIERS].reverse().find((t) => n >= t.from) ?? (TIERS[0] as Tier)
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Margen del presupuesto del cliente `n`: el del tramo y, desde cierto cliente, cada vez menor. */
export function marginFor(n: number): number {
  const base = tierFor(n).margin
  if (n < MARGIN_DECAY.from) return base
  return Math.max(MARGIN_DECAY.floor, base - MARGIN_DECAY.step * (n - MARGIN_DECAY.from + 1))
}

/** Rubro y nombre del cliente `n`: salen de un mazo barajado con la semilla, sin repetirse. */
function clientFor(seed: string, n: number): { rubro: Rubro; client: string } {
  const deck = shuffle(
    rngFor(seed, 'libre', 'mazo'),
    RUBROS.flatMap((rubro) => rubro.names.map((client) => ({ rubro, client }))),
  )
  return deck[(n - 1) % deck.length] as { rubro: Rubro; client: string }
}

/** Cliente número `n` (desde 1) de la partida con esta semilla. */
export function generateClient(seed: string, n: number): LevelDef {
  const rng = rngFor(seed, 'libre', n, 'cliente')
  const tier = tierFor(n)
  const { rubro, client } = clientFor(seed, n)
  // Visitas del día (miles) que dan el pico por hora del tramo en el bloque más cargado.
  const peak = FREE_TRAFFIC.peak * FREE_TRAFFIC.growth ** (n - 1) * between(rng, 0.9, 1.1)
  const shares = rubro.shares ?? BALANCE.blocks.map((b) => b.share)
  const perVisit = Math.max(...BALANCE.blocks.map((b, i) => (shares[i] ?? b.share) / b.hours))
  const base = peak / perVisit / 1000
  const visits = Array.from({ length: 8 }, () => round1(base * between(rng, 0.85, 1.15)))
  const known = knownEvent(rng)
  const pool = tier.events.filter((e) => rubro.events.includes(e))
  const first: EventId = pick<EventId>(rng, pool.length > 0 ? pool : ['falla_instancia'])
  const others = pool.filter((e) => e !== first && !sameGroup(e, first))
  const second = others.length > 0 && rng() < tier.second ? pick(rng, others) : null
  const after = tier.aftershock ? AFTERSHOCKS[first] : undefined

  const draft: LevelDef = {
    id: n,
    chapter: 0,
    client,
    kind: rubro.kind,
    emoji: rubro.emoji,
    brief: '',
    budget: 999,
    pay: 0,
    visits,
    ...(known ? { known: [known] } : {}),
    ...(rubro.shares ? { shares: rubro.shares } : {}),
    reads: rubro.reads,
    cacheable: rubro.cacheable,
    staticShare: rubro.staticShare,
    uploads: rubro.uploads,
    needsS3: rubro.needsS3,
    unlocks: [],
    decoys: [],
    events: [first],
    ...(second ? { review: { events: [second], chance: 1 } } : {}),
    ...(after ? { aftershock: after } : {}),
    lesson: EVENTS[first].lesson,
  }
  // El presupuesto sale de la arquitectura más barata que resuelve el caso, con un margen.
  const ref = reference(draft)
  const budget = Math.max(5, Math.ceil(ref.cost * marginFor(n)))
  const pay = Math.max(100, Math.round((40 + 9 * budget) / 10) * 10)
  const avg = ref.visits.reduce((s, v) => s + v, 0) / ref.visits.length
  const text = brief(rubro, avg, [first, ...(second ? [second] : [])])
  return { ...draft, visits: ref.visits, brief: text, budget, pay }
}

function sameGroup(a: EventId, b: EventId): boolean {
  const g = EVENT_GROUP[a]
  return g !== undefined && g === EVENT_GROUP[b]
}

/** A veces el pronóstico anuncia un día con más gente de noche. */
function knownEvent(rng: Rng): NonNullable<LevelDef['known']>[number] | null {
  if (rng() >= 0.4) return null
  const day = 1 + Math.floor(rng() * 6)
  const pct = pick(rng, [20, 30, 40])
  const label = pick(rng, KNOWN_EVENTS)
  return {
    day,
    text: `${label}: de noche llega un ${pct} % más de gente.`,
    nightMult: 1 + pct / 100,
  }
}

function brief(rubro: Rubro, base: number, events: EventId[]): string {
  const share = rubro.shares ?? [0.06, 0.44, 0.5]
  const when =
    share[2] >= 0.7
      ? ', casi todas de noche y en pocas horas'
      : share[1] > share[2]
        ? ', sobre todo de día'
        : ', sobre todo de noche'
  const hints = [...new Set(events.map((e) => EVENT_HINTS[e]).filter(Boolean))]
  return [rubro.intro, `Unas ${Math.round(base)} mil visitas al día${when}.`, ...hints].join(' ')
}

// --- Arquitectura de referencia: la más barata que deja todos los días en verde ---

/** Arquitecturas candidatas, de la más barata a la más cara (costo fijo por día). */
function candidates(level: LevelDef): Node[][] {
  let uid = 0
  const node = (service: ServiceId, extra: Partial<Node> = {}): Node => ({
    uid: `ref${uid++}`,
    service,
    opts: [],
    ...extra,
  })
  const sizes: Ec2Size[] = ['small', 'large', 'xlarge']
  const webs: Node[][] = []
  for (const size of sizes) webs.push([node('ec2', { size, zone: 'a' })])
  for (const k of [2, 3, 4])
    for (const size of sizes)
      webs.push([
        node('alb'),
        ...Array.from({ length: k }, (_, i) => node('ec2', { size, zone: i % 2 ? 'b' : 'a' })),
      ])
  for (const size of sizes) webs.push([node('alb'), node('ec2', { size, opts: ['asg'] })])

  const dbs: Node[][] = []
  for (const size of ['small', 'large'] as RdsSize[])
    for (const opts of [[], ['multi_az'], ['replica'], ['multi_az', 'replica']] as OptionId[][])
      dbs.push([node('rds', { size, zone: 'a', opts })])

  const events = [...level.events, ...(level.review?.events ?? [])]
  const needsS3 = level.uploads || level.needsS3 || events.some((e) => e === 'factura_s3')
  const s3Opts: OptionId[] = []
  if (events.some((e) => e === 'sobrescritura' || e === 'borrado')) s3Opts.push('versionado')
  if (events.includes('factura_s3')) s3Opts.push('ciclo_vida')
  const storage = needsS3 ? [node('s3', { size: 'standard', opts: s3Opts })] : []

  const extras: Node[][] = [[], [node('cloudfront')], [node('elasticache')]]
  extras.push([node('cloudfront'), node('elasticache')])

  const boards: Node[][] = []
  for (const w of webs)
    for (const d of dbs) for (const x of extras) boards.push([...w, ...d, ...storage, ...x])
  const fixedCost = (b: Node[]) => b.reduce((s, n) => s + nodeCost(n), 0)
  return boards.sort((a, b) => fixedCost(a) - fixedCost(b))
}

/** Todos los calendarios posibles de sorpresas (como los sortea la partida: días 2 a 4). */
function plans(level: LevelDef): EventPlan[] {
  const eventId = level.events[0] ?? null
  const reviewId = level.review?.events[0] ?? null
  const out: EventPlan[] = []
  for (const eventDay of [1, 2, 3]) {
    if (!reviewId) out.push({ eventDay, eventId, reviewDay: -1, reviewId: null })
    else
      for (const reviewDay of [1, 2, 3].filter((d) => d !== eventDay))
        out.push({ eventDay, eventId, reviewDay, reviewId })
  }
  return out
}

/** Costo diario máximo del tablero si aguanta en verde los 8 días con cada calendario, o null. */
function passes(level: LevelDef, board: Node[], schedules: EventPlan[]): number | null {
  let maxCost = 0
  for (const plan of schedules) {
    let sticky: EventId[] = []
    for (let day = 0; day < level.visits.length; day++) {
      const event = scheduledEvent(level, plan, day)
      const sim = simulateDay({ level, board, day, event, sticky, broken: [] })
      if (sim.state !== 'verde') return null
      maxCost = Math.max(maxCost, sim.cost)
      if (event && STICKY.includes(event) && !sticky.includes(event)) sticky = [...sticky, event]
    }
  }
  return maxCost
}

/**
 * Costo diario de la arquitectura más barata que resuelve el caso. Si ninguna candidata alcanza
 * (tráfico muy alto), se baja el tráfico hasta que una alcance: nunca sale un cliente imposible.
 */
function reference(level: LevelDef): { cost: number; visits: number[] } {
  let current = level
  for (let attempt = 0; attempt < 8; attempt++) {
    const schedules = plans(current)
    for (const board of candidates(current)) {
      const cost = passes(current, board, schedules)
      if (cost !== null) return { cost, visits: current.visits }
    }
    current = { ...current, visits: current.visits.map((v) => round1(v * 0.85)) }
  }
  return { cost: 30, visits: current.visits }
}
