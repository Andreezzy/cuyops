// Máquina de estados de la partida. Cada acción recibe un estado y devuelve uno nuevo.
// Las acciones inválidas devuelven el mismo estado (la interfaz ya las deshabilita).
import { CARD_IDS, CARDS, isDebt } from '../content/cards.ts'
import {
  CONFIG_IDS,
  CLASSES,
  CONFIGS,
  FREE_CLASSES,
  TOGGLE_IDS,
  configBlocker,
  effectiveId,
  isUnlockable,
} from '../content/configs.ts'
import { INCIDENT_IDS, INCIDENTS } from '../content/incidents.ts'
import { PRACTICE_IDS, PRACTICES, UPGRADE_IDS } from '../content/practices.ts'
import { CONSULTANT_FEE, TEAM, TEAM_IDS, TEAM_SLOTS } from '../content/team.ts'
import { BALANCE, BOSS_POOL, DECKS, priceForAct } from '../content/world.ts'
import { generateContract } from './contract.ts'
import { resolveIncident } from './incidents.ts'
import { pick, rngFor, shuffle } from './rng.ts'
import { allCards, cardCounter, effectiveBoard, simulateDay } from './simulate.ts'
import {
  LAYERS,
  type Board,
  type BossId,
  type CardId,
  type Contract,
  type CardInstance,
  type ConfigId,
  type DayResult,
  type IncidentId,
  type IncidentRecord,
  type DeckId,
  type Layer,
  type Modifiers,
  type Reward,
  type RoundState,
  type RunState,
  type ShopItem,
  type ShopState,
  type SkipBonus,
  type TeamId,
} from './types.ts'

export const TOTAL_DAYS = BALANCE.deploys * BALANCE.daysPerDeploy

const emptyBoard = (): Board => ({ borde: [], computo: [], datos: [], integracion: [], seguridad: [] })

export function modifiersOf(state: RunState): Modifiers {
  return {
    practices: state.practices,
    upgrades: state.upgrades,
    devopsStacks: state.devopsStacks,
    syntheticStacks: state.syntheticStacks,
    debtPenalty: debtPenaltyOf(state.round.hand),
    team: state.team,
    cuyStacks: state.cuyStacks,
  }
}

/** Cartas en la mano: el Pasante con acceso root suma 2. */
export function handSizeOf(state: RunState): number {
  return BALANCE.handSize + (state.team.includes('pasante_root') ? 2 : 0)
}

/** Satisfacción que restan las cartas de deuda técnica en la mano. */
export function debtPenaltyOf(hand: CardInstance[]): number {
  return hand.reduce((sum, c) => sum + (CARDS[c.id].debt ?? 0), 0)
}

/** Hasta qué día (exclusivo) se ve el pronóstico: día siguiente + lo que revelen tus cartas. */
export function visibleUntil(state: RunState): number {
  if (state.practices.includes('pruebas_carga')) return TOTAL_DAYS
  const next = state.round.deployIndex * BALANCE.daysPerDeploy
  const n = cardCounter(state.round.board)
  return Math.min(TOTAL_DAYS, next + 1 + (n('cloudwatch') > 0 ? 2 : 0))
}

/**
 * Security Hub: eventos sorpresa del acto a los que la arquitectura desplegada es vulnerable hoy.
 * (Solo los que golpearían; los de demanda y los que no aplican quedan fuera.)
 */
export function vulnerabilities(state: RunState): IncidentId[] {
  const board = effectiveBoard(state.round.board)
  if (!cardCounter(board)('securityhub')) return []
  const ctx = { act: state.act, seed: state.seed, contractIndex: state.contractIndex, day: 0, practices: state.practices }
  return INCIDENT_IDS.filter((id) => {
    const def = INCIDENTS[id]
    if (def.minAct > state.act || id === 'interplanetario' || id === 'mundial') return false
    if (state.contract.kind === 'estatico' && !def.staticOk) return false
    return resolveIncident(id, board, ctx).outcome === 'golpe'
  })
}

/** GuardDuty revela los días con bots o ataques. */
export function revealsThreats(state: RunState): boolean {
  return cardCounter(state.round.board)('guardduty') > 0
}

/**
 * ¿Se ve de antemano el evento sorpresa de ese día? Solo si el día está en el pronóstico y tienes
 * la carta que lo detecta: CloudWatch (alarmas operativas) o GuardDuty (amenazas de seguridad).
 */
export function incidentRevealed(state: RunState, day: number): boolean {
  const id = state.contract.incidents[day]
  if (!id || day >= visibleUntil(state)) return false
  return cardCounter(state.round.board)(INCIDENTS[id].detector) > 0
}

export function slotsOf(state: RunState): Record<Layer, number> {
  const extra =
    (DECKS[state.deckId].extraSecuritySlot ? 1 : 0) + (state.practices.includes('landing_zone') ? 1 : 0)
  return { ...BALANCE.slots, seguridad: BALANCE.slots.seguridad + extra }
}

/** Precio en $ de algo que vale `units` unidades, según el acto actual. */
export function priceOf(state: RunState, units: number): number {
  return priceForAct(state.act, units)
}

export function isFinalContract(state: RunState): boolean {
  return state.act === 3 && state.contractIndex === 2
}

// ---------- Robo de cartas ----------

function drawCards(state: RunState, round: RoundState, count: number, salt: string): RoundState {
  let drawPile = [...round.drawPile]
  let discard = [...round.discard]
  const hand = [...round.hand]
  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0) {
      if (discard.length === 0) break
      drawPile = shuffle(rngFor(state.seed, 'reshuffle', state.act, state.contractIndex, salt, i), discard)
      discard = []
    }
    const card = drawPile.shift()
    if (card) hand.push(card)
  }
  return { ...round, drawPile, discard, hand }
}

// ---------- Inicio de partida y de contrato ----------

function startContract(state: RunState, contract: Contract): RunState {
  let drawPile = shuffle(rngFor(state.seed, 'deck', state.act, state.contractIndex), state.deck)
  const board = emptyBoard()

  // Plantillas IaC: 2 cartas de la arquitectura anterior ya desplegadas.
  if (state.practices.includes('iac') && state.lastBoard.length > 0) {
    const order: Layer[] = ['computo', 'datos', 'borde', 'integracion', 'seguridad']
    const wanted = [...state.lastBoard].sort(
      (a, b) => order.indexOf(CARDS[a.id].layer) - order.indexOf(CARDS[b.id].layer),
    )
    let placed = 0
    for (const prev of wanted) {
      if (placed >= 2) break
      const found = drawPile.find((c) => c.id === prev.id)
      if (!found) continue
      drawPile = drawPile.filter((c) => c.uid !== found.uid)
      board[CARDS[found.id].layer].push(found)
      placed++
    }
  }

  const redesigns = BALANCE.redesigns + (state.practices.includes('soporte_business') ? 1 : 0)
  const round: RoundState = {
    drawPile,
    hand: [],
    discard: [],
    board,
    placedNow: [],
    deployIndex: 0,
    redesignsLeft: redesigns,
    days: [],
    queue: 0,
    supportAt: -1,
    refactorsNow: 0,
    escalated: false,
  }
  const next: RunState = { ...state, contract, offers: [], phase: 'contrato', review: null, shop: null }
  const size = handSizeOf(state)
  return { ...next, round: drawCards(next, guaranteeLayers(round, contract, size), size, 'inicio') }
}

/**
 * Reordena el mazo para que la mano inicial tenga al menos una carta de cada capa obligatoria
 * (si el mazo la tiene). Evita contratos imposibles por mala suerte en el robo.
 */
function guaranteeLayers(round: RoundState, contract: Contract, handSize: number): RoundState {
  const pile = [...round.drawPile]
  const missing = contract.requiredLayers.filter((layer) => round.board[layer].length === 0)
  // En apps dinámicas la capa de Datos necesita una base de datos, no solo S3.
  const fits = (id: CardId, layer: Layer) =>
    CARDS[id].layer === layer &&
    (layer !== 'datos' || contract.kind === 'estatico' ? true : id === 'rds' || id === 'dynamodb' || id === 'aurora')
  for (const layer of missing) {
    const inHand = pile.slice(0, handSize).some((c) => fits(c.id, layer))
    if (inHand) continue
    const idx = pile.findIndex((c, i) => i >= handSize && fits(c.id, layer))
    if (idx < 0) continue
    // Cambia la última carta de la mano que no sea de una capa obligatoria.
    for (let j = handSize - 1; j >= 0; j--) {
      const card = pile[j]
      const needed = card && contract.requiredLayers.some((l) => fits(card.id, l))
      if (card && !needed) {
        const swap = pile[idx] as CardInstance
        pile[idx] = card
        pile[j] = swap
        break
      }
    }
  }
  return { ...round, drawPile: pile }
}

// ---------- Tablero de guardia ----------

export function currentBoss(state: RunState): BossId | null {
  return state.contractIndex === 2 ? (state.bosses[state.act - 1] ?? null) : null
}

/** Prepara las ofertas del Tablero de guardia: 2 clientes, o el incidente. */
function prepareSelection(state: RunState): RunState {
  const boss = currentBoss(state)
  const { seed, act, contractIndex, deckId } = state
  let offers: Contract[]
  // El incidente y una de las dos ofertas son «seguros»: clientes que tu mazo actual puede atender.
  const owned = state.deck.map((c) => effectiveId(c.id, c.cfg))
  if (boss) offers = [generateContract(seed, act, contractIndex, boss, deckId, 0, null, owned)]
  else {
    const first = generateContract(seed, act, contractIndex, null, deckId, 0, null)
    const second = generateContract(seed, act, contractIndex, null, deckId, 1, first.clientId, owned)
    offers = [first, second]
  }
  return { ...state, phase: 'seleccion', offers, review: null, shop: null }
}

export function chooseContract(state: RunState, index: number): RunState {
  const contract = state.offers[index]
  if (state.phase !== 'seleccion' || !contract) return state
  return startContract(state, contract)
}

/** Bono determinista por delegar el contrato actual (null si es el incidente). */
export function skipBonus(state: RunState): SkipBonus | null {
  if (currentBoss(state)) return null
  const rng = rngFor(state.seed, 'delegar', state.act, state.contractIndex)
  const roll = rng()
  const upgrades = UPGRADE_IDS.filter((id) => !state.upgrades.includes(id))
  if (roll < 0.35 && upgrades.length > 0) return { kind: 'upgrade', upgradeId: pick(rng, upgrades) }
  if (roll < 0.65) {
    const rares = CARD_IDS.filter((id) => CARDS[id].rarity === 'rara' || CARDS[id].rarity === 'poco_comun')
    return { kind: 'card', cardId: pick(rng, rares) }
  }
  return { kind: 'cash', amount: priceOf(state, 3 + state.act) }
}

/** Delega (salta) el contrato actual a cambio de su bono. El incidente no se puede delegar. */
export function delegateContract(state: RunState): RunState {
  const bonus = skipBonus(state)
  if (state.phase !== 'seleccion' || !bonus) return state
  let next: RunState = { ...state }
  if (bonus.kind === 'cash') next = { ...next, cash: next.cash + bonus.amount }
  if (bonus.kind === 'upgrade') next = { ...next, upgrades: [...next.upgrades, bonus.upgradeId] }
  if (bonus.kind === 'card') {
    next = {
      ...next,
      deck: [...next.deck, { uid: `c${next.uidCounter}`, id: bonus.cardId }],
      uidCounter: next.uidCounter + 1,
    }
  }
  next = {
    ...next,
    history: [
      ...next.history,
      { name: 'Contrato delegado', emoji: '', boss: null, profit: 0, target: 0, won: true, skipped: true },
    ],
  }
  return prepareSelection({ ...next, contractIndex: next.contractIndex + 1 })
}

export function newRun(seed: string, deckId: DeckId): RunState {
  const deck = DECKS[deckId]
  const cards: CardInstance[] = deck.cards.map((card, i) =>
    typeof card === 'string' ? { uid: `c${i}`, id: card } : { uid: `c${i}`, id: card.id, cfg: [...card.cfg] },
  )
  const bossRng = rngFor(seed, 'bosses')
  const bosses = BOSS_POOL.map((pool) => pick(bossRng, pool))
  const base: RunState = {
    seed,
    deckId,
    act: 1,
    contractIndex: 0,
    phase: 'contrato',
    deck: cards,
    practices: [...deck.practices],
    upgrades: [],
    cash: deck.cash,
    errorBudget: BALANCE.startErrorBudget,
    endReason: null,
    totalProfit: 0,
    devopsStacks: 0,
    syntheticStacks: 0,
    uidCounter: cards.length,
    bosses,
    // Se reemplazan al elegir el contrato.
    contract: generateContract(seed, 1, 0, null, deckId),
    offers: [],
    round: {
      drawPile: [],
      hand: [],
      discard: [],
      board: emptyBoard(),
      placedNow: [],
      deployIndex: 0,
      redesignsLeft: 0,
      days: [],
      queue: 0,
      supportAt: -1,
      refactorsNow: 0,
      escalated: false,
    },
    lastBoard: [],
    review: null,
    shop: null,
    history: [],
    incidentLog: [],
    team: [],
    cuyStacks: 0,
    unlocked: [],
  }
  return prepareSelection(base)
}

// ---------- Acciones del contrato ----------

export function canPlace(state: RunState, uid: string): boolean {
  const { round } = state
  if (state.phase !== 'contrato' || round.deployIndex >= BALANCE.deploys) return false
  const card = round.hand.find((c) => c.uid === uid)
  if (!card) return false
  if (isDebt(card.id)) return false
  if (round.placedNow.length + round.refactorsNow >= BALANCE.maxPerDeploy) return false
  const layer = CARDS[card.id].layer
  return round.board[layer].length < slotsOf(state)[layer]
}

export function placeCard(state: RunState, uid: string): RunState {
  if (!canPlace(state, uid)) return state
  const { round } = state
  const card = round.hand.find((c) => c.uid === uid)
  if (!card) return state
  const layer = CARDS[card.id].layer
  return {
    ...state,
    round: {
      ...round,
      hand: round.hand.filter((c) => c.uid !== uid),
      board: { ...round.board, [layer]: [...round.board[layer], card] },
      placedNow: [...round.placedNow, uid],
    },
  }
}

function removeFromBoard(board: Board, uid: string): { board: Board; card: CardInstance | null } {
  let found: CardInstance | null = null
  const next = { ...board }
  for (const layer of LAYERS) {
    const card = board[layer].find((c) => c.uid === uid)
    if (card) {
      found = card
      next[layer] = board[layer].filter((c) => c.uid !== uid)
    }
  }
  return { board: next, card: found }
}

/** Devuelve a la mano una carta colocada en este despliegue. */
export function returnCard(state: RunState, uid: string): RunState {
  const { round } = state
  if (state.phase !== 'contrato' || !round.placedNow.includes(uid)) return state
  const { board, card } = removeFromBoard(round.board, uid)
  if (!card) return state
  return {
    ...state,
    round: {
      ...round,
      board,
      hand: [...round.hand, card],
      placedNow: round.placedNow.filter((x) => x !== uid),
    },
  }
}

export function canRetire(state: RunState, card: CardInstance): boolean {
  if (state.phase !== 'contrato' || state.round.placedNow.includes(card.uid)) return false
  if (state.round.deployIndex >= BALANCE.deploys) return false
  if (state.practices.includes('reservadas') && (card.id === 'ec2' || card.id === 'rds')) return false
  return true
}

/** Retira del tablero una carta de un despliegue anterior (va al descarte). */
export function retireCard(state: RunState, uid: string): RunState {
  const { round } = state
  const { board, card } = removeFromBoard(round.board, uid)
  if (!card || !canRetire(state, card)) return state
  return { ...state, round: { ...round, board, discard: [...round.discard, card] } }
}

export function redesign(state: RunState, uids: string[]): RunState {
  const { round } = state
  if (state.phase !== 'contrato' || round.redesignsLeft <= 0) return state
  const selected = round.hand.filter((c) => uids.includes(c.uid))
  if (selected.length === 0 || selected.length > BALANCE.redesignMax) return state
  const base: RoundState = {
    ...round,
    hand: round.hand.filter((c) => !uids.includes(c.uid)),
    discard: [...round.discard, ...selected],
    redesignsLeft: round.redesignsLeft - 1,
  }
  return {
    ...state,
    round: drawCards(state, base, selected.length, `rediseno-${round.redesignsLeft}-${round.deployIndex}`),
  }
}

/** Vista previa del próximo día con el tablero actual (para la interfaz). */
export function previewDay(state: RunState): DayResult | null {
  const { round } = state
  const day = round.deployIndex * BALANCE.daysPerDeploy
  if (day >= TOTAL_DAYS) return null
  return simulateDay({
    board: round.board,
    contract: state.contract,
    day,
    mods: modifiersOf(state),
    queueIn: round.queue,
    seed: state.seed,
    isLastDay: day === TOTAL_DAYS - 1,
    escalated: round.escalated,
    hideIncident: !incidentRevealed(state, day),
  })
}

// ---------- Configurar al colocar ----------

/** Lo que se elige al colocar una carta: tipo de instancia (EC2) e interruptores (Spot, Multi-AZ). */
export interface PlacementChoice {
  type: ConfigId | null
  toggles: ConfigId[]
}

export interface PlacementOptions {
  /** Clases del servicio (null = la de base) con su disponibilidad; null si no tiene clases. */
  types: { id: ConfigId | null; available: boolean }[] | null
  /** Interruptores desbloqueados que admite la carta. */
  toggles: ConfigId[]
}

export function placementOptions(state: RunState, card: CardInstance): PlacementOptions {
  const list = CLASSES[card.id]
  const types = list
    ? [null, ...list].map((id) => ({
        id,
        available: id === null || FREE_CLASSES.includes(id) || state.unlocked.includes(id),
      }))
    : null
  const toggles = TOGGLE_IDS.filter((t) => state.unlocked.includes(t) && CONFIGS[t].cards.includes(card.id))
  return { types, toggles }
}

/** ¿La carta tiene algo que elegir antes de colocarla? (más de una clase disponible, o interruptores) */
export function needsChoice(state: RunState, card: CardInstance): boolean {
  const options = placementOptions(state, card)
  const classes = options.types?.filter((t) => t.available).length ?? 0
  return classes > 1 || options.toggles.length > 0
}

/** La elección actual de una carta (lo que ya trae puesto). */
export function currentChoice(card: CardInstance): PlacementChoice {
  return {
    type: card.cfg?.find((c) => CONFIGS[c].group === 'tipo') ?? null,
    toggles: (card.cfg ?? []).filter((c) => CONFIGS[c].toggle === true),
  }
}

/** La carta con la elección aplicada; ignora lo que no esté desbloqueado o no aplique. */
export function withChoice(state: RunState, card: CardInstance, choice: PlacementChoice): CardInstance {
  const options = placementOptions(state, card)
  const keep = (card.cfg ?? []).filter((c) => CONFIGS[c].group !== 'tipo' && !CONFIGS[c].toggle)
  const type =
    options.types?.some((t) => t.id === choice.type && t.available) && choice.type ? [choice.type] : []
  const toggles = choice.toggles.filter((t) => options.toggles.includes(t))
  const cfg = [...type, ...keep, ...toggles]
  return cfg.length > 0 ? { ...card, cfg } : { uid: card.uid, id: card.id }
}

/** ¿Se puede reconfigurar esta carta ahora (en la mano o en el tablero, antes de desplegar)? */
export function canConfigure(state: RunState, uid: string): boolean {
  if (state.phase !== 'contrato' || state.round.deployIndex >= BALANCE.deploys) return false
  const card =
    state.round.hand.find((c) => c.uid === uid) ??
    LAYERS.flatMap((layer) => state.round.board[layer]).find((c) => c.uid === uid)
  return !!card && needsChoice(state, card)
}

/** Aplica la elección a la carta donde esté (mano o tablero); el mazo la recuerda para el próximo contrato. */
export function configureCard(state: RunState, uid: string, choice: PlacementChoice): RunState {
  if (!canConfigure(state, uid)) return state
  const apply = (c: CardInstance) => (c.uid === uid ? withChoice(state, c, choice) : c)
  const board = { ...state.round.board }
  for (const layer of LAYERS) board[layer] = board[layer].map(apply)
  return {
    ...state,
    deck: state.deck.map(apply),
    round: { ...state.round, hand: state.round.hand.map(apply), board },
  }
}

/** Configura una carta de la mano y la coloca en el tablero en un solo paso. */
export function placeConfigured(state: RunState, uid: string, choice: PlacementChoice): RunState {
  if (!canPlace(state, uid)) return state
  return placeCard(configureCard(state, uid, choice), uid)
}

// ---------- Deuda técnica y escalada de SLA ----------

export function refactorPrice(state: RunState): number {
  return priceOf(state, BALANCE.refactorPrice)
}

export function canRefactor(state: RunState, uid: string): boolean {
  const { round } = state
  const card = round.hand.find((c) => c.uid === uid)
  return (
    state.phase === 'contrato' &&
    !!card &&
    isDebt(card.id) &&
    round.deployIndex < BALANCE.deploys &&
    round.placedNow.length + round.refactorsNow < BALANCE.maxPerDeploy &&
    state.cash >= refactorPrice(state)
  )
}

/** Paga una deuda técnica: usa un cupo de despliegue y $, y la saca del mazo para siempre. */
export function refactorDebt(state: RunState, uid: string): RunState {
  if (!canRefactor(state, uid)) return state
  const { round } = state
  return {
    ...state,
    cash: state.cash - refactorPrice(state),
    deck: state.deck.filter((c) => c.uid !== uid),
    round: { ...round, hand: round.hand.filter((c) => c.uid !== uid), refactorsNow: round.refactorsNow + 1 },
  }
}

export function canEscalate(state: RunState): boolean {
  return state.phase === 'contrato' && state.round.deployIndex === 1 && !state.round.escalated
}

/** Escala el SLA: los días 3–6 pagan ×1,5, pero las multas por solicitudes perdidas se triplican. */
export function escalateSla(state: RunState): RunState {
  if (!canEscalate(state)) return state
  return { ...state, round: { ...state.round, escalated: true } }
}

export function deploy(state: RunState): RunState {
  const { round } = state
  if (state.phase !== 'contrato' || round.deployIndex >= BALANCE.deploys) return state
  let devopsStacks = state.devopsStacks
  let queue = round.queue
  const days = [...round.days]
  for (let i = 0; i < BALANCE.daysPerDeploy; i++) {
    const day = round.deployIndex * BALANCE.daysPerDeploy + i
    const result = simulateDay({
      board: round.board,
      contract: state.contract,
      day,
      mods: { ...modifiersOf(state), devopsStacks },
      queueIn: queue,
      seed: state.seed,
      isLastDay: day === TOTAL_DAYS - 1,
      escalated: round.escalated,
    })
    days.push(result)
    queue = result.queuedOut
    if (state.practices.includes('devops') && result.lost < 0.001 && result.served > 0) devopsStacks++
  }
  const deployIndex = round.deployIndex + 1
  let next: RunState = {
    ...state,
    devopsStacks,
    round: { ...round, days, queue, deployIndex, placedNow: [], refactorsNow: 0 },
  }
  if (deployIndex >= BALANCE.deploys) return closeContract(next)
  const missing = handSizeOf(next) - next.round.hand.length
  next = { ...next, round: drawCards(next, next.round, missing, `despliegue-${deployIndex}`) }
  return next
}

// ---------- Cierre del contrato ----------

function closeContract(state: RunState): RunState {
  const { round, contract } = state
  const board = effectiveBoard(round.board)
  const n = cardCounter(board)
  const cards = allCards(board)
  const withCfg = (id: CardInstance['id'], cfg: ConfigId) => cards.some((c) => c.id === id && c.cfg?.includes(cfg))
  const grossProfit = round.days.reduce((sum, d) => sum + d.profit, 0)
  let auditPenalty = 0
  if (contract.boss === 'auditoria' && grossProfit > 0) {
    const relational = cards.filter((c) => c.id === 'rds' || c.id === 'aurora')
    const rdsOk = relational.every((c) => c.cfg?.includes('cifrado'))
    const controls = [withCfg('iam', 'mfa'), withCfg('kms', 'rotacion'), n('cloudtrail') > 0, rdsOk]
    const missing = controls.filter((ok) => !ok).length
    auditPenalty = grossProfit * 0.1 * missing * (n('guardduty') ? 0.5 : 1)
  }
  let conditionPenalty = 0
  const protectedData =
    (n('kms') && n('iam')) || n('macie') || withCfg('rds', 'cifrado') || withCfg('aurora', 'cifrado')
  if (contract.condition === 'filtracion_datos' && !protectedData && grossProfit > 0) {
    conditionPenalty = grossProfit * 0.3
  }
  const profit = grossProfit - auditPenalty - conditionPenalty
  const won = profit >= contract.target
  const noLossDay = round.days.every((d) => d.profit >= 0)
  const anyCollapse = round.days.some((d) => d.collapsed)

  // Bonos en $ que se suman a la caja además de la ganancia.
  const rewards: Reward[] = []
  let practices = state.practices
  if (won) {
    rewards.push({ label: contract.boss ? 'Bono por vencer al jefe' : 'Bono del cliente', amount: Math.round(contract.target * BALANCE.clientBonus * (contract.boss ? 2 : 1)) })
    if (noLossDay && practices.includes('etiquetas') && profit > 0) {
      rewards.push({ label: 'Etiquetas de costos', amount: Math.round(profit * BALANCE.tagsBonus) })
    }
    if (noLossDay && n('budgets') && profit > 0) {
      rewards.push({ label: 'AWS Budgets', amount: Math.round(profit * BALANCE.budgetsBonus) })
    }
  }
  const played = state.history.filter((h) => !h.skipped).length
  if (practices.includes('startup_credits')) {
    rewards.push({ label: 'Créditos de startup', amount: BALANCE.startupCredits })
    if (played + 1 >= BALANCE.startupContracts) practices = practices.filter((p) => p !== 'startup_credits')
  }
  // Deuda técnica: los atajos de este contrato ensucian el mazo.
  const debtAdded: CardId[] = []
  const computeOnBoard = round.board.computo.length > 0
  if (anyCollapse) debtAdded.push('deuda_hotfix')
  if (computeOnBoard && !n('iam')) debtAdded.push('deuda_cve')
  if (n('lambda') >= 2 && !n('cloudwatch')) debtAdded.push('deuda_fatiga')
  const hits = round.days.filter((d) => d.incidentOutcome === 'golpe').map((d) => d.incidentId)
  if (hits.includes('ssrf')) debtAdded.push('deuda_cve')
  if (hits.includes('puerto_22')) debtAdded.push('deuda_cve')
  let uidCounter = state.uidCounter
  const debtCards: CardInstance[] = debtAdded.map((id) => ({ uid: `c${uidCounter++}`, id }))
  // Inspector encuentra y parchea una vulnerabilidad conocida del mazo.
  let deck = [...state.deck, ...debtCards]
  if (n('inspector')) {
    const cve = deck.find((c) => c.id === 'deuda_cve')
    if (cve) deck = deck.filter((c) => c.uid !== cve.uid)
  }
  const incidentLog: IncidentRecord[] = [
    ...state.incidentLog,
    ...round.days.flatMap((d) =>
      d.incidentId && d.incidentOutcome ? [{ id: d.incidentId, outcome: d.incidentOutcome }] : [],
    ),
  ]

  if (state.team.includes('consultor')) {
    rewards.push({ label: 'Tarifa del Consultor carísimo', amount: -priceOf(state, CONSULTANT_FEE) })
  }
  // El Cuy de producción aprende de cada evento que defendiste.
  const defended = round.days.filter((d) => d.incidentOutcome === 'defendido').length
  const cuyStacks = state.cuyStacks + (state.team.includes('cuy_produccion') ? 0.2 * defended : 0)
  const cashBefore = state.cash
  const cashAfter = Math.round(cashBefore + profit + rewards.reduce((sum, r) => sum + r.amount, 0))
  const bankrupt = cashAfter < 0
  const syntheticStacks =
    state.syntheticStacks + (won && !anyCollapse && state.practices.includes('monitoreo_sintetico') ? 1 : 0)
  const forgiven = !won && !bankrupt && state.errorBudget > 0 && !isFinalContract(state)

  return {
    ...state,
    phase: 'revision',
    cash: cashAfter,
    practices,
    syntheticStacks,
    deck,
    incidentLog,
    cuyStacks,
    uidCounter,
    totalProfit: state.totalProfit + profit,
    lastBoard: allCards(round.board),
    review: {
      won,
      forgiven,
      bankrupt,
      grossProfit,
      auditPenalty,
      conditionPenalty,
      profit,
      target: contract.target,
      rewards,
      cashBefore,
      cashAfter,
      debtAdded,
    },
    history: [
      ...state.history,
      { name: contract.name, emoji: contract.emoji, boss: contract.boss, profit, target: contract.target, won },
    ],
  }
}

export function continueAfterReview(state: RunState): RunState {
  const review = state.review
  if (state.phase !== 'revision' || !review) return state
  if (review.bankrupt) return { ...state, phase: 'derrota', endReason: 'quiebra' }
  if (review.won && isFinalContract(state)) return { ...state, phase: 'victoria' }
  if (!review.won && !review.forgiven) return { ...state, phase: 'derrota', endReason: 'meta' }
  const errorBudget = review.won ? state.errorBudget : state.errorBudget - 1
  const next: RunState = { ...state, errorBudget, phase: 'tienda' }
  return { ...next, shop: generateShop(next, 0) }
}

// ---------- Soporte ----------

export function supportPrice(state: RunState): number {
  return state.practices.includes('soporte_business') ? 0 : priceOf(state, BALANCE.supportPrice)
}

export function canCallSupport(state: RunState): boolean {
  const { round } = state
  return (
    state.phase === 'contrato' &&
    round.deployIndex < BALANCE.deploys &&
    round.supportAt !== round.deployIndex &&
    state.cash >= supportPrice(state)
  )
}

/** Paga a soporte para recibir un consejo de estrategia en este despliegue. */
export function callSupport(state: RunState): RunState {
  if (!canCallSupport(state)) return state
  return {
    ...state,
    cash: state.cash - supportPrice(state),
    round: { ...state.round, supportAt: state.round.deployIndex },
  }
}

// ---------- Tienda ----------

type ShopRarity = 'comun' | 'poco_comun' | 'rara' | 'legendaria'
const SHOP_RARITIES: ShopRarity[] = ['comun', 'poco_comun', 'rara', 'legendaria']

function rollRarity(rng: () => number, act: number): ShopRarity {
  const odds = BALANCE.rarityOdds[act - 1] ?? BALANCE.rarityOdds[0] ?? [1, 0, 0, 0]
  let roll = rng()
  for (let i = 0; i < SHOP_RARITIES.length; i++) {
    roll -= odds[i] ?? 0
    if (roll < 0) return SHOP_RARITIES[i] ?? 'comun'
  }
  return 'comun'
}

const cardRarity = (id: CardInstance['id']): ShopRarity => {
  const rarity = CARDS[id].rarity
  return rarity === 'inicial' ? 'comun' : rarity
}

/** Cartas del mazo a las que se les puede aplicar esta configuración. */
export function configTargets(state: RunState, configId: ConfigId): CardInstance[] {
  return state.deck.filter((c) => configBlocker(c, configId) === null)
}

function generateShop(state: RunState, rerolls: number): ShopState {
  const rng = rngFor(state.seed, 'shop', state.act, state.contractIndex, rerolls)
  const items: ShopItem[] = []

  // 2 servicios, a veces ya configurados (la única forma de conseguir lo que se elige al crear).
  const cardIds: CardInstance['id'][] = []
  for (let tries = 0; cardIds.length < 2 && tries < 50; tries++) {
    const rarity = rollRarity(rng, state.act)
    const pool = CARD_IDS.filter((id) => cardRarity(id) === rarity && !cardIds.includes(id))
    if (pool.length > 0) cardIds.push(pick(rng, pool))
  }
  for (const cardId of cardIds) {
    let cfg: ConfigId[] | undefined
    if (rng() < 0.35) {
      const options = CONFIG_IDS.filter((c) => !isUnlockable(c) && configBlocker({ id: cardId }, c, true) === null)
      if (options.length > 0) cfg = [pick(rng, options)]
    }
    const cfgPrice = cfg ? (BALANCE.configPrice[CONFIGS[cfg[0] as ConfigId].rarity] ?? 2) : 0
    items.push({
      kind: 'card',
      cardId,
      ...(cfg ? { cfg } : {}),
      price: priceOf(state, BALANCE.cardPrice[CARDS[cardId].rarity] + cfgPrice),
      sold: false,
    })
  }

  // 3 configuraciones, preferentemente aplicables a tu mazo.
  const useful = CONFIG_IDS.filter((c) =>
    isUnlockable(c)
      ? !state.unlocked.includes(c) &&
        !FREE_CLASSES.includes(c) &&
        state.deck.some((card) => CONFIGS[c].cards.includes(card.id))
      : !CONFIGS[c].onlyNew && configTargets(state, c).length > 0,
  )
  const configIds: ConfigId[] = []
  for (let tries = 0; configIds.length < 3 && tries < 60; tries++) {
    const rarity = rollRarity(rng, state.act)
    const pool = useful.filter((c) => CONFIGS[c].rarity === rarity && !configIds.includes(c))
    if (pool.length > 0) configIds.push(pick(rng, pool))
  }
  for (const configId of configIds) {
    items.push({
      kind: 'config',
      configId,
      price: priceOf(state, BALANCE.configPrice[CONFIGS[configId].rarity]),
      sold: false,
    })
  }

  // 1 buena práctica (antes del jefe final, la contramedida de región).
  const available = PRACTICE_IDS.filter((id) => !state.practices.includes(id))
  let practiceId = available.length > 0 ? pick(rng, available) : null
  const beforeFinal = state.act === 3 && state.contractIndex === 1
  if (beforeFinal && !state.practices.includes('multi_region')) practiceId = 'multi_region'
  if (practiceId) {
    items.push({ kind: 'practice', practiceId, price: priceOf(state, PRACTICES[practiceId].price), sold: false })
  }
  if (beforeFinal && !state.deck.some((c) => c.id === 'route53') && !cardIds.includes('route53')) {
    items.push({ kind: 'card', cardId: 'route53', price: priceOf(state, BALANCE.cardPrice.comun), sold: false })
  }

  // 1 integrante para el Equipo.
  if (state.team.length < TEAM_SLOTS) {
    const free = TEAM_IDS.filter((id) => !state.team.includes(id))
    let teamId: TeamId | null = null
    for (let tries = 0; !teamId && tries < 20; tries++) {
      const rarity = rollRarity(rng, state.act)
      const pool = free.filter((id) => TEAM[id].rarity === (rarity === 'legendaria' ? 'rara' : rarity))
      if (pool.length > 0) teamId = pick(rng, pool)
    }
    teamId ??= free.length > 0 ? pick(rng, free) : null
    // Primero en la tienda: es la compra que más cambia la partida.
    if (teamId) items.unshift({ kind: 'team', teamId, price: priceOf(state, TEAM[teamId].price), sold: false })
  }

  const upgrades = UPGRADE_IDS.filter((id) => !state.upgrades.includes(id))
  if (upgrades.length > 0) {
    items.push({
      kind: 'upgrade',
      upgradeId: pick(rng, upgrades),
      price: priceOf(state, BALANCE.upgradePrice),
      sold: false,
    })
  }
  return { items, rerolls, removedCard: false }
}

export function rerollPrice(state: RunState): number {
  return priceOf(state, BALANCE.rerollBase + (state.shop?.rerolls ?? 0))
}

export function canBuy(state: RunState, index: number): boolean {
  const item = state.shop?.items[index]
  if (state.phase !== 'tienda' || !item || item.sold || state.cash < item.price) return false
  if (item.kind === 'practice' && state.practices.length >= BALANCE.maxPractices) return false
  if (item.kind === 'config') {
    if (isUnlockable(item.configId)) return !state.unlocked.includes(item.configId)
    if (configTargets(state, item.configId).length === 0) return false
  }
  if (item.kind === 'team' && (state.team.length >= TEAM_SLOTS || state.team.includes(item.teamId))) return false
  return true
}

export function teamSellValue(state: RunState, id: TeamId): number {
  return teamSellValueForAct(state.act, id)
}

/** Lo que devuelve despedir a un integrante en un acto: la mitad de su precio. */
export function teamSellValueForAct(act: number, id: TeamId): number {
  return Math.floor(priceForAct(act, TEAM[id].price) / 2)
}

/**
 * Despide a un integrante del Equipo y recupera la mitad de su precio. El que no documenta se lleva
 * el conocimiento: 2 cartas al azar salen del mazo.
 */
export function fireTeam(state: RunState, id: TeamId): RunState {
  if (state.phase !== 'tienda' || !state.team.includes(id)) return state
  let deck = state.deck
  if (id === 'no_documenta') {
    const rng = rngFor(state.seed, 'despido', state.act, state.contractIndex)
    const lost = shuffle(rng, deck.filter((c) => !isDebt(c.id))).slice(0, 2).map((c) => c.uid)
    deck = deck.filter((c) => !lost.includes(c.uid))
  }
  return {
    ...state,
    deck,
    team: state.team.filter((x) => x !== id),
    cuyStacks: id === 'cuy_produccion' ? 0 : state.cuyStacks,
    cash: state.cash + teamSellValue(state, id),
  }
}

/** Compra una configuración y la aplica a una carta del mazo. */
export function buyConfig(state: RunState, index: number, uid: string): RunState {
  const shop = state.shop
  const item = shop?.items[index]
  if (!shop || !item || item.kind !== 'config' || !canBuy(state, index)) return state
  const card = state.deck.find((c) => c.uid === uid)
  if (!card || configBlocker(card, item.configId) !== null) return state
  const items = shop.items.map((it, i) => (i === index ? { ...it, sold: true } : it))
  return {
    ...state,
    cash: state.cash - item.price,
    shop: { ...shop, items },
    deck: state.deck.map((c) => (c.uid === uid ? { ...c, cfg: [...(c.cfg ?? []), item.configId] } : c)),
  }
}

export function buy(state: RunState, index: number): RunState {
  const shop = state.shop
  const item = shop?.items[index]
  if (!shop || !item || !canBuy(state, index)) return state
  if (item.kind === 'config' && !isUnlockable(item.configId)) return state
  const items = shop.items.map((it, i) => (i === index ? { ...it, sold: true } : it))
  let next: RunState = { ...state, cash: state.cash - item.price, shop: { ...shop, items } }
  if (item.kind === 'card') {
    const card: CardInstance = { uid: `c${next.uidCounter}`, id: item.cardId }
    if (item.cfg) card.cfg = [...item.cfg]
    next = { ...next, deck: [...next.deck, card], uidCounter: next.uidCounter + 1 }
  } else if (item.kind === 'config') {
    next = { ...next, unlocked: [...next.unlocked, item.configId] }
  } else if (item.kind === 'team') {
    next = { ...next, team: [...next.team, item.teamId] }
  } else if (item.kind === 'practice') {
    next = {
      ...next,
      practices: [...next.practices, item.practiceId],
      errorBudget: next.errorBudget + (item.practiceId === 'game_day' ? 1 : 0),
    }
  } else {
    next = { ...next, upgrades: [...next.upgrades, item.upgradeId] }
  }
  return next
}

export function sellPractice(state: RunState, practiceId: RunState['practices'][number]): RunState {
  if (state.phase !== 'tienda' || !state.practices.includes(practiceId)) return state
  return {
    ...state,
    practices: state.practices.filter((p) => p !== practiceId),
    cash: state.cash + Math.floor(priceOf(state, PRACTICES[practiceId].price) / 2),
  }
}

export function removePrice(state: RunState): number {
  return priceOf(state, BALANCE.removePrice)
}

export function sellValue(state: RunState, practiceId: RunState['practices'][number]): number {
  return Math.floor(priceOf(state, PRACTICES[practiceId].price) / 2)
}

export function canRemoveCard(state: RunState): boolean {
  return (
    state.phase === 'tienda' &&
    !!state.shop &&
    !state.shop.removedCard &&
    state.cash >= removePrice(state) &&
    state.deck.length > 6
  )
}

export function removeCard(state: RunState, uid: string): RunState {
  if (!canRemoveCard(state) || !state.shop) return state
  return {
    ...state,
    deck: state.deck.filter((c) => c.uid !== uid),
    cash: state.cash - removePrice(state),
    shop: { ...state.shop, removedCard: true },
  }
}

export function reroll(state: RunState): RunState {
  const shop = state.shop
  const price = rerollPrice(state)
  if (state.phase !== 'tienda' || !shop || state.cash < price) return state
  const next: RunState = { ...state, cash: state.cash - price }
  return { ...next, shop: { ...generateShop(next, shop.rerolls + 1), removedCard: shop.removedCard } }
}

export function leaveShop(state: RunState): RunState {
  if (state.phase !== 'tienda') return state
  const lastOfAct = state.contractIndex === 2
  return prepareSelection({
    ...state,
    act: lastOfAct ? state.act + 1 : state.act,
    contractIndex: lastOfAct ? 0 : state.contractIndex + 1,
  })
}
