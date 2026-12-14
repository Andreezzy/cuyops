// Acciones de la campaña. Cada una recibe el estado y devuelve uno nuevo (inmutable).
import { BALANCE } from '../content/balance.ts'
import { FREE_SCORE } from '../content/libre.ts'
import { techParentService } from '../content/catalog.ts'
import { LEVELS, levelById, type LevelDef } from '../content/levels.ts'
import {
  EC2_SIZES,
  OPTIONS,
  RDS_SIZES,
  S3_CLASSES,
  SERVICES,
  START_TECH,
  TECH,
} from '../content/services.ts'
import { generateClient } from './generador.ts'
import { pick, rngFor, type Rng } from './rng.ts'
import { scheduledEvent, STICKY } from './schedule.ts'
import { simulateDay } from './sim.ts'
import type {
  CampaignState,
  DayResult,
  EventId,
  LevelPlay,
  Node,
  OptionId,
  ServiceId,
  TechId,
} from './types.ts'

/** El nivel que se está jugando: el de la campaña o el cliente generado del modo libre. */
export function levelOf(play: LevelPlay): LevelDef {
  return play.def ?? levelById(play.levelId)
}

/** Garantiza que el mercado contenga las tecnologías de todos los niveles ya desbloqueados. */
export function syncUnlockedMarket(state: CampaignState): CampaignState {
  if (state.free) return state
  const market = [...state.market]
  let changed = false
  for (const level of LEVELS) {
    if (!levelAvailable(state, level.id)) continue
    for (const t of [...level.unlocks, ...level.decoys]) {
      if (!market.includes(t)) {
        market.push(t)
        changed = true
      }
    }
  }
  return changed ? { ...state, market } : state
}

export function newCampaign(seed: string): CampaignState {
  return syncUnlockedMarket({
    seed,
    money: BALANCE.startMoney,
    owned: [...START_TECH],
    market: [...START_TECH],
    stars: {},
    attempts: {},
    log: [],
    play: null,
  })
}

/** Un nivel se puede jugar si es el primero o si ya se completó el anterior. */
export function levelAvailable(state: CampaignState, id: number): boolean {
  return id === LEVELS[0]?.id || state.stars[id - 1] !== undefined
}

export function startLevel(state: CampaignState, levelId: number): CampaignState {
  if (!levelAvailable(state, levelId)) return state
  const level = levelById(levelId)
  const attempt = (state.attempts[levelId] ?? 0) + 1
  const play = newPlay(level, attempt, rngFor(state.seed, 'nivel', levelId, attempt))
  const market = [...state.market]
  for (const t of [...level.unlocks, ...level.decoys]) if (!market.includes(t)) market.push(t)
  return { ...state, market, attempts: { ...state.attempts, [levelId]: attempt }, play }
}

/** Un intento nuevo de un nivel: sortea el día y el evento de las sorpresas. */
function newPlay(level: LevelDef, attempt: number, rng: Rng): LevelPlay {
  const levelId = level.id
  // El evento lección cae entre el día 2 y el 4 (índices 1 a 3).
  const eventDay = 1 + Math.floor(rng() * 3)
  const eventId = level.events.length > 0 ? pick(rng, level.events) : null
  let reviewDay = -1
  let reviewId: EventId | null = null
  if (level.review && rng() < level.review.chance) {
    // El repaso también cae entre el día 2 y el 4, en otro día que la lección.
    const days = [1, 2, 3].filter((d) => d !== eventDay)
    reviewDay = pick(rng, days)
    reviewId = pick(rng, level.review.events)
  }
  const play: LevelPlay = {
    levelId,
    attempt,
    board: [],
    days: [],
    progress: 0,
    status: 'jugando',
    eventDay,
    eventId,
    reviewDay,
    reviewId,
    downZone: rng() < 0.5 ? 'a' : 'b',
    sticky: [],
    broken: [],
    uidCounter: 0,
    stars: 0,
    earned: 0,
  }
  return play
}

/** Todo el catálogo: en el modo libre está a la venta desde el primer cliente. */
const ALL_TECH = Object.keys(TECH) as TechId[]

/** Partida nueva del modo libre: lo básico, el catálogo entero en el mercado y el primer cliente. */
export function newFreeRun(seed: string): CampaignState {
  return startFreeClient({
    seed,
    money: BALANCE.startMoney,
    owned: [...START_TECH],
    market: [...ALL_TECH],
    stars: {},
    attempts: {},
    log: [],
    play: null,
    free: { completed: 0, over: false, score: 0, clients: [] },
  })
}

/** Genera el siguiente cliente del modo libre a partir de la semilla de la partida. */
export function startFreeClient(state: CampaignState): CampaignState {
  const free = state.free
  if (!free || free.over) return state
  const n = free.completed + 1
  if (state.play?.levelId === n) return state
  const def = generateClient(state.seed, n)
  const play: LevelPlay = { ...newPlay(def, 1, rngFor(state.seed, 'libre', n, 'dias')), def }
  return { ...state, attempts: { ...state.attempts, [n]: 1 }, play }
}

export function leaveLevel(state: CampaignState): CampaignState {
  return { ...state, play: null }
}

export function retryLevel(state: CampaignState): CampaignState {
  if (state.free) return state
  return state.play ? startLevel({ ...state, play: null }, state.play.levelId) : state
}

/** Motivo por el que no se puede aprender esta tecnología (o null si se puede comprar). */
export function buyBlocker(state: CampaignState, tech: TechId): string | null {
  if (state.owned.includes(tech)) return 'Ya la aprendiste.'
  if (!state.market.includes(tech)) return 'Aún no está disponible en la tienda.'
  const parent = SERVICES[techParentService(tech)]
  if (parent.tech !== tech && !state.owned.includes(parent.tech)) {
    return `Requiere ${parent.name}`
  }
  const price = TECH[tech].price
  if (state.money < price) return `Te faltan $${price - state.money}`
  return null
}

/** Aprender algo del mercado. */
export function buy(state: CampaignState, tech: TechId): CampaignState {
  if (buyBlocker(state, tech) !== null) return state
  const price = TECH[tech].price
  return { ...state, money: state.money - price, owned: [...state.owned, tech] }
}

/** Lo que se puede elegir al colocar o editar una carta. */
export interface NodeSpec {
  service: ServiceId
  size?: Node['size']
  zone?: Node['zone']
  opts: OptionId[]
}

/** Servicios que admiten más de una carta en el tablero. */
const MULTIPLE: ServiceId[] = ['ec2']
export const MAX_EC2 = 4

/** Por qué no se puede colocar o guardar esta carta (o null si se puede). */
export function specBlocker(state: CampaignState, spec: NodeSpec, editing?: string): string | null {
  const play = state.play
  if (!play || play.status !== 'jugando') return 'No hay un encargo en curso.'
  const owns = (t: TechId) => state.owned.includes(t)
  const def = SERVICES[spec.service]
  if (!owns(def.tech)) return `Primero aprende ${def.name} en el mercado.`
  const others = play.board.filter((n) => n.uid !== editing)
  if (!MULTIPLE.includes(spec.service) && others.some((n) => n.service === spec.service)) {
    return `Ya tienes ${def.name} en el tablero.`
  }
  if (spec.service === 'ec2' && others.filter((n) => n.service === 'ec2').length >= MAX_EC2) {
    return `Máximo ${MAX_EC2} cartas de EC2.`
  }
  const sizeTech =
    spec.service === 'ec2' && spec.size && spec.size in EC2_SIZES
      ? EC2_SIZES[spec.size as keyof typeof EC2_SIZES].tech
      : spec.service === 'rds' && spec.size && spec.size in RDS_SIZES
        ? RDS_SIZES[spec.size as keyof typeof RDS_SIZES].tech
        : spec.service === 's3' && spec.size && spec.size in S3_CLASSES
          ? S3_CLASSES[spec.size as keyof typeof S3_CLASSES].tech
          : null
  if (sizeTech && !owns(sizeTech)) return `Primero aprende ${TECH[sizeTech].name} en el mercado.`
  for (const o of spec.opts) {
    const opt = OPTIONS[o]
    if (opt.service !== spec.service) return `${opt.name} no aplica a ${def.name}.`
    if (!owns(opt.tech)) return `Primero aprende ${opt.name} en el mercado.`
  }
  if (spec.opts.includes('bd') && spec.opts.includes('asg')) {
    return 'Un servidor con la base de datos instalada no puede ser parte de un grupo de Auto Scaling.'
  }
  if (
    spec.opts.includes('bd') &&
    others.some((n) => n.service === 'rds' || n.opts.includes('bd'))
  ) {
    return 'Ya tienes una base de datos en el tablero.'
  }
  if (spec.opts.includes('asg') && !others.some((n) => n.service === 'alb')) {
    return 'Para repartir las visitas entre los servidores de Auto Scaling necesitas un ALB en el tablero.'
  }
  return null
}

function normalize(spec: NodeSpec): Omit<Node, 'uid'> {
  const node: Omit<Node, 'uid'> = { service: spec.service, opts: [...new Set(spec.opts)] }
  if (spec.size) node.size = spec.size
  if (spec.service === 'ec2' && !spec.opts.includes('asg')) node.zone = spec.zone ?? 'a'
  return node
}

export function placeNode(state: CampaignState, spec: NodeSpec): CampaignState {
  const play = state.play
  if (!play || specBlocker(state, spec)) return state
  const uid = `n${play.uidCounter + 1}`
  return {
    ...state,
    play: {
      ...play,
      uidCounter: play.uidCounter + 1,
      board: [...play.board, { uid, ...normalize(spec) }],
    },
  }
}

export function updateNode(state: CampaignState, uid: string, spec: NodeSpec): CampaignState {
  const play = state.play
  if (!play || specBlocker(state, spec, uid)) return state
  return {
    ...state,
    play: {
      ...play,
      board: play.board.map((n) => (n.uid === uid ? { uid, ...normalize(spec) } : n)),
    },
  }
}

/**
 * Reemplaza un servidor dañado por uno nuevo con la misma configuración. La base vuelve a funcionar,
 * pero vacía: lo perdido no se recupera.
 */
export function replaceNode(state: CampaignState, uid: string): CampaignState {
  const play = state.play
  if (!play || play.status !== 'jugando' || !play.broken.includes(uid)) return state
  const fresh = `n${play.uidCounter + 1}`
  return {
    ...state,
    play: {
      ...play,
      uidCounter: play.uidCounter + 1,
      board: play.board.map((n) => (n.uid === uid ? { ...n, uid: fresh } : n)),
      broken: play.broken.filter((b) => b !== uid),
    },
  }
}

export function removeNode(state: CampaignState, uid: string): CampaignState {
  const play = state.play
  if (!play || play.status !== 'jugando') return state
  let board = play.board.filter((n) => n.uid !== uid)
  // Sin ALB, los grupos de Auto Scaling vuelven a ser un servidor fijo en la zona A.
  if (!board.some((n) => n.service === 'alb')) {
    board = board.map((n) =>
      n.opts.includes('asg') ? { ...n, opts: n.opts.filter((o) => o !== 'asg'), zone: 'a' } : n,
    )
  }
  return { ...state, play: { ...play, board, broken: play.broken.filter((b) => b !== uid) } }
}

/** Evento que cae en un día (índice desde 0). */
export function eventFor(play: LevelPlay, day: number): EventId | null {
  return scheduledEvent(levelOf(play), play, day)
}

/** Aviso de riesgo en el pronóstico: la sorpresa ya pasó y puede volver. */
export function aftershockWarning(play: LevelPlay): string | null {
  const after = levelOf(play).aftershock
  return after && play.days.length > play.eventDay ? after.warning : null
}

export function starsFor(days: number): number {
  if (days <= BALANCE.stars.tres) return 3
  if (days <= BALANCE.stars.dos) return 2
  return 1
}

/** Simula el día siguiente del nivel. */
export function runDay(state: CampaignState): CampaignState {
  const play = state.play
  if (!play || play.status !== 'jugando') return state
  const level = levelOf(play)
  const day = play.days.length
  const event = eventFor(play, day)
  const sim = simulateDay({
    level,
    board: play.board,
    day,
    event,
    sticky: play.sticky,
    broken: play.broken,
  })
  const delta = BALANCE.progress[sim.state]
  const progress = Math.min(100, Math.max(0, play.progress + delta))
  const result: DayResult = { ...sim, delta, progress }
  const days = [...play.days, result]

  let sticky = [...play.sticky]
  if (event && STICKY.includes(event) && !sticky.includes(event)) sticky.push(event)
  // El disco deja de estar lleno cuando los archivos pasan a S3.
  if (play.board.some((n) => n.service === 's3')) sticky = sticky.filter((e) => e !== 'disco_lleno')
  // Sin copias, la EC2 que perdió el disco de la base queda dañada hasta que se reemplaza.
  let broken = [...play.broken]
  const dbEc2 = play.board.some((n) => n.service === 'rds')
    ? undefined
    : play.board.find((n) => n.service === 'ec2' && n.opts.includes('bd'))
  if (event === 'disco_bd' && dbEc2 && !play.board.some((n) => n.service === 'backup')) {
    broken = [...new Set([...broken, dbEc2.uid])]
  }

  const reds = days.filter((d) => d.state === 'rojo').length
  let status: LevelPlay['status'] = 'jugando'
  if (progress >= 100) status = 'ganado'
  else if (days.length >= BALANCE.maxDays || reds >= BALANCE.maxRed) status = 'perdido'

  let next: CampaignState = {
    ...state,
    log: sim.event
      ? [...state.log, { id: sim.event.id, outcome: sim.event.outcome, level: play.levelId }]
      : state.log,
    play: { ...play, days, progress, sticky, broken, status },
  }
  if (status === 'ganado') next = finishLevel(next, level)
  // En el modo libre, el primer cliente que se va termina la partida.
  if (status === 'perdido' && next.free) next = { ...next, free: { ...next.free, over: true } }
  return next
}

/** Ahorro del cliente en los días verdes: se suma al pago como bono. */
export function savingsBonus(level: LevelDef, days: readonly DayResult[]): number {
  return Math.round(
    days
      .filter((d) => d.state === 'verde')
      .reduce((s, d) => s + Math.max(0, level.budget - d.cost), 0),
  )
}

/** Puntos de un cliente del modo libre: por estrella y por cada $1 de ahorro. */
export function freePoints(stars: number, saved: number): number {
  return stars * FREE_SCORE.perStar + saved * FREE_SCORE.perDollarSaved
}

function finishLevel(state: CampaignState, level: LevelDef): CampaignState {
  const play = state.play
  if (!play) return state
  const stars = starsFor(play.days.length)
  // Repetir un nivel ya completado paga solo el bono por ahorro.
  const first = state.stars[level.id] === undefined
  const earned = (first ? level.pay : 0) + savingsBonus(level, play.days)
  return syncUnlockedMarket({
    ...state,
    money: state.money + earned,
    stars: { ...state.stars, [level.id]: Math.max(stars, state.stars[level.id] ?? 0) },
    used: { ...state.used, [level.id]: [...new Set(play.board.map((n) => n.service))] },
    play: { ...play, stars, earned },
    ...(state.free ? { free: freeAfter(state.free, level, stars, play.days) } : {}),
  })
}

/** La partida libre después de completar un cliente: suma sus puntos y lo agrega al resumen. */
function freeAfter(
  free: NonNullable<CampaignState['free']>,
  level: LevelDef,
  stars: number,
  days: readonly DayResult[],
): NonNullable<CampaignState['free']> {
  const saved = savingsBonus(level, days)
  const points = freePoints(stars, saved)
  const result = { id: level.id, client: level.client, emoji: level.emoji, stars, saved, points }
  return {
    ...free,
    completed: level.id,
    score: free.score + points,
    clients: [...free.clients, result],
  }
}

/** Pronóstico del día siguiente: visitas esperadas (sin contar sorpresas). */
export function forecast(play: LevelPlay): number {
  const level = levelOf(play)
  return (level.visits[play.days.length] ?? 0) * 1000
}

/** Costo del próximo día con el tablero actual, calculado igual que la factura (sin sorpresas). */
export function previewCost(play: LevelPlay): number {
  const level = levelOf(play)
  return simulateDay({
    level,
    board: play.board,
    day: play.days.length,
    event: null,
    sticky: play.sticky,
    broken: play.broken,
  }).cost
}
