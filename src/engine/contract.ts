// Generación determinista de contratos (cliente + curva de demanda + eventos + meta).
import { BALANCE, BOSSES, CLIENTS, DECKS, EVENTS } from '../content/world.ts'
import { between, pick, rngFor } from './rng.ts'
import type { BossId, CardId, Contract, CurveShape, DayEvent, DeckId, Layer, Requirement } from './types.ts'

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
  const target = Math.max(50, Math.round((baseSum * valuePerK * factor) / 10) * 10)

  const requirements = [...client.requirements]
  if (deckId === 'fintech' && act >= 2 && !requirements.includes('cumplimiento')) {
    requirements.push('cumplimiento')
  }
  const requiredLayers: Layer[] =
    client.kind === 'estatico' ? ['borde', 'datos'] : ['borde', 'computo', 'datos']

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
  }
}
