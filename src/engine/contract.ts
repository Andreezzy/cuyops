// Generación determinista de contratos (cliente + curva de demanda + eventos + meta).
import { CARDS } from '../content/cards.ts'
import { BALANCE, BOSSES, CLIENTS, CONDITIONS, DECKS, EVENTS } from '../content/world.ts'
import { between, pick, rngFor } from './rng.ts'
import type {
  BossId,
  CardId,
  ConditionId,
  Contract,
  CurveShape,
  DayEvent,
  DeckId,
  Layer,
  Requirement,
} from './types.ts'

/** Cartas mínimas que cumplen cada requisito. */
const REQUIREMENT_CARDS: Record<Requirement, CardId[]> = {
  archivos: ['s3'],
  relacional: ['rds'],
  global: ['cloudfront'],
  usuarios: ['cognito'],
  asincrono: ['sqs'],
  tiempo_real: ['kinesis'],
  analitica: ['s3', 'athena'],
  cumplimiento: ['kms', 'cloudtrail'],
  alta_disponibilidad: [],
  ia: ['ec2_g'],
}

const DAYS = BALANCE.deploys * BALANCE.daysPerDeploy

function curve(shape: CurveShape, base: number, rng: () => number): number[] {
  const days: number[] = []
  for (let d = 0; d < DAYS; d++) {
    let factor: number
    switch (shape) {
      case 'estable':
        factor = between(rng, 0.9, 1.1)
        break
      case 'creciente':
        factor = 0.6 + 0.16 * d + between(rng, -0.05, 0.05)
        break
      case 'finde':
        factor = ([0.8, 0.9, 1, 1.1, 1.6, 1.7][d] ?? 1) + between(rng, -0.05, 0.05)
        break
      case 'picos':
        factor = between(rng, 0.8, 1.1)
        break
    }
    days.push(base * factor)
  }
  return days
}

export function generateContract(
  seed: string,
  act: number,
  index: number,
  boss: BossId | null,
  deckId: DeckId,
  variant = 0,
  excludeClientId: string | null = null,
  deckCards: readonly CardId[] = [],
): Contract {
  const rng = rngFor(seed, 'contract', act, index, variant)
  const deck = DECKS[deckId]
  // El primer contrato de la partida siempre se puede cumplir con el mazo inicial.
  const firstContract = act === 1 && index === 0
  const pool = CLIENTS.filter(
    (c) =>
      c.minAct <= act &&
      c.maxAct >= act &&
      (boss === null || c.kind === 'dinamico') &&
      c.id !== excludeClientId &&
      (!firstContract ||
        c.requirements.every((req) => REQUIREMENT_CARDS[req].every((id) => deck.cards.includes(id)))),
  )
  const client = pick(rng, pool)
  const base = (BALANCE.baseDemandByAct[act - 1] ?? 50) * between(rng, 0.85, 1.15)
  const demand = curve(client.shape, base, rng)
  const events: (DayEvent | null)[] = demand.map(() => null)

  // Un pico garantizado en los clientes de tipo «picos».
  if (client.shape === 'picos' && boss !== 'black_friday') {
    const day = 2 + Math.floor(rng() * 4)
    events[day] = 'campana'
  }
  // Eventos aleatorios (no en el primer día).
  for (let d = 1; d < DAYS; d++) {
    if (events[d] !== null || rng() > 0.12) continue
    const options = (Object.keys(EVENTS) as DayEvent[]).filter((e) => EVENTS[e].minAct <= act)
    events[d] = pick(rng, options)
  }
  if (boss === 'black_friday') {
    events[3] = null
    events[4] = null
  }

  // La meta se calcula con la demanda antes de los eventos.
  const baseSum = demand.reduce((a, b) => a + b, 0)
  const finalDemand = demand.map((value, d) => {
    const event = events[d]
    let v = value * (event ? EVENTS[event].factor : 1)
    if (boss === 'black_friday' && (d === 3 || d === 4)) v *= 4
    return Math.round(v)
  })

  const valuePerK =
    Math.round((BALANCE.valueByAct[act - 1] ?? 1) * client.valueMult * deck.valueMult * 100) / 100
  const factor =
    (BALANCE.targetFactor[act - 1]?.[index] ?? 1) * (client.kind === 'estatico' ? BALANCE.staticTargetMult : 1)
  // Los bots no pagan: la meta se calcula solo con el tráfico legítimo.
  const target = Math.max(50, Math.round((baseSum * (1 - client.mix.bots) * valuePerK * factor) / 10) * 10)

  const requirements = [...client.requirements]
  if (deckId === 'fintech' && act >= 2 && !requirements.includes('cumplimiento')) {
    requirements.push('cumplimiento')
  }
  const requiredLayers: Layer[] =
    client.kind === 'estatico' ? ['borde', 'datos'] : ['borde', 'computo', 'datos']
  const picked = pickCondition(rng, act, index, boss, client.kind, requirements, deckCards)

  return {
    clientId: client.id,
    name: boss ? `${client.name} · ${BOSSES[boss].name}` : client.name,
    emoji: boss ? BOSSES[boss].emoji : client.emoji,
    description: client.description,
    kind: client.kind,
    valuePerK,
    requiredLayers,
    requirements,
    demand: finalDemand,
    events,
    target,
    boss,
    act,
    index,
    mix: client.mix,
    shape: client.shape,
    ...picked,
  }
}

const LAYER_PRIORITY: Layer[] = ['computo', 'datos', 'borde', 'integracion', 'seguridad']
const EXTRA_REQUIREMENTS: Requirement[] = ['archivos', 'usuarios', 'asincrono', 'global', 'relacional', 'cumplimiento']
const CONDITION_DAY: Partial<Record<ConditionId, number>> = {
  mantenimiento_rds: 3,
  despliegue_defectuoso: 2,
  cambio_requisitos: 2,
}

/** El servicio más repetido del mazo (desempata por importancia de la capa). */
export function mostRepeatedCard(deckCards: readonly CardId[]): CardId | null {
  const counts = new Map<CardId, number>()
  for (const id of deckCards) if (!CARDS[id].debt) counts.set(id, (counts.get(id) ?? 0) + 1)
  let best: CardId | null = null
  for (const [id, count] of counts) {
    if (best === null) {
      best = id
      continue
    }
    const bestCount = counts.get(best) ?? 0
    const better =
      count > bestCount ||
      (count === bestCount &&
        LAYER_PRIORITY.indexOf(CARDS[id].layer) < LAYER_PRIORITY.indexOf(CARDS[best].layer))
    if (better) best = id
  }
  return best
}

function pickCondition(
  rng: () => number,
  act: number,
  index: number,
  boss: BossId | null,
  kind: 'dinamico' | 'estatico',
  requirements: Requirement[],
  deckCards: readonly CardId[],
): Pick<Contract, 'condition' | 'conditionTarget' | 'extraRequirement' | 'conditionDay'> {
  const none = { condition: null, conditionTarget: null, extraRequirement: null, conditionDay: 0 }
  // El primer contrato de la partida y los incidentes no traen condición.
  if (boss || (act === 1 && index === 0)) return none
  if (rng() > (BALANCE.conditionChance[act - 1] ?? 1)) return none
  const pool = (Object.keys(CONDITIONS) as ConditionId[]).filter((id) => {
    if (CONDITIONS[id].minAct > act) return false
    if (kind === 'estatico') return id === 'ddos' || id === 'avalancha_fotos' || id === 'filtracion_datos'
    if (id === 'avalancha_fotos') return requirements.includes('archivos') || requirements.includes('analitica')
    if (id === 'incidente_servicio') return deckCards.length > 0
    return true
  })
  const condition = pick(rng, pool)
  const extraOptions = EXTRA_REQUIREMENTS.filter((r) => !requirements.includes(r))
  return {
    condition,
    conditionTarget: condition === 'incidente_servicio' ? mostRepeatedCard(deckCards) : null,
    extraRequirement: condition === 'cambio_requisitos' && extraOptions.length > 0 ? pick(rng, extraOptions) : null,
    conditionDay: CONDITION_DAY[condition] ?? 1 + Math.floor(rng() * 4),
  }
}
