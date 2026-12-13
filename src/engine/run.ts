// Máquina de estados de la partida. Cada acción recibe un estado y devuelve uno nuevo.
// Las acciones inválidas devuelven el mismo estado (la interfaz ya las deshabilita).
import { CARD_IDS, CARDS } from '../content/cards.ts'
import { PRACTICE_IDS, PRACTICES, UPGRADE_IDS, UPGRADE_PRICE } from '../content/practices.ts'
import { BALANCE, BOSS_POOL, DECKS } from '../content/world.ts'
import { generateContract } from './contract.ts'
import { pick, rngFor, shuffle } from './rng.ts'
import { allCards, cardCounter, simulateDay } from './simulate.ts'
import {
  LAYERS,
  type Board,
  type BossId,
  type CardId,
  type Contract,
  type CardInstance,
  type DayResult,
  type DeckId,
  type Layer,
  type Modifiers,
  type Reward,
  type RoundState,
  type RunState,
  type ShopItem,
  type ShopState,
  type SkipBonus,
} from './types.ts'

export const TOTAL_DAYS = BALANCE.deploys * BALANCE.daysPerDeploy

const emptyBoard = (): Board => ({ borde: [], computo: [], datos: [], integracion: [], seguridad: [] })

export function modifiersOf(state: RunState): Modifiers {
  return {
    practices: state.practices,
    upgrades: state.upgrades,
    devopsStacks: state.devopsStacks,
    syntheticStacks: state.syntheticStacks,
  }
}

export function slotsOf(state: RunState): Record<Layer, number> {
  const extra =
    (DECKS[state.deckId].extraSecuritySlot ? 1 : 0) + (state.practices.includes('landing_zone') ? 1 : 0)
  return { ...BALANCE.slots, seguridad: BALANCE.slots.seguridad + extra }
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
  }
  const next: RunState = { ...state, contract, offers: [], phase: 'contrato', review: null, shop: null }
  return { ...next, round: drawCards(next, round, BALANCE.handSize, 'inicio') }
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
  if (boss) offers = [generateContract(seed, act, contractIndex, boss, deckId)]
  else {
    const first = generateContract(seed, act, contractIndex, null, deckId, 0)
    const second = generateContract(seed, act, contractIndex, null, deckId, 1, first.clientId)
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
  return { kind: 'credits', amount: 3 + state.act }
}

/** Delega (salta) el contrato actual a cambio de su bono. El incidente no se puede delegar. */
export function delegateContract(state: RunState): RunState {
  const bonus = skipBonus(state)
  if (state.phase !== 'seleccion' || !bonus) return state
  let next: RunState = { ...state }
  if (bonus.kind === 'credits') next = { ...next, credits: next.credits + bonus.amount }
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
  const cards: CardInstance[] = deck.cards.map((id, i) => ({ uid: `c${i}`, id }))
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
    credits: deck.credits,
    errorBudget: BALANCE.startErrorBudget,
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
    },
    lastBoard: [],
    review: null,
    shop: null,
    history: [],
  }
  return prepareSelection(base)
}

// ---------- Acciones del contrato ----------

export function canPlace(state: RunState, uid: string): boolean {
  const { round } = state
  if (state.phase !== 'contrato' || round.deployIndex >= BALANCE.deploys) return false
  const card = round.hand.find((c) => c.uid === uid)
  if (!card) return false
  if (round.placedNow.length >= BALANCE.maxPerDeploy) return false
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
  })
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
    })
    days.push(result)
    queue = result.queuedOut
    if (state.practices.includes('devops') && result.lost < 0.001 && result.served > 0) devopsStacks++
  }
  const deployIndex = round.deployIndex + 1
  let next: RunState = {
    ...state,
    devopsStacks,
    round: { ...round, days, queue, deployIndex, placedNow: [] },
  }
  if (deployIndex >= BALANCE.deploys) return closeContract(next)
  const missing = BALANCE.handSize - next.round.hand.length
  next = { ...next, round: drawCards(next, next.round, missing, `despliegue-${deployIndex}`) }
  return next
}

// ---------- Cierre del contrato ----------

function closeContract(state: RunState): RunState {
  const { round, contract } = state
  const n = cardCounter(round.board)
  const grossProfit = round.days.reduce((sum, d) => sum + d.profit, 0)
  let auditPenalty = 0
  if (contract.boss === 'auditoria' && !(n('iam') && n('kms') && n('cloudtrail')) && grossProfit > 0) {
    auditPenalty = grossProfit * (n('guardduty') ? 0.15 : 0.3)
  }
  const profit = grossProfit - auditPenalty
  const won = profit >= contract.target
  const noLossDay = round.days.every((d) => d.profit >= 0)
  const anyCollapse = round.days.some((d) => d.collapsed)

  const rewards: Reward[] = []
  let practices = state.practices
  if (won) {
    rewards.push({ label: contract.boss ? 'Jefe superado' : 'Contrato cumplido', amount: contract.boss ? BALANCE.reward.boss : BALANCE.reward.contract })
    if (round.redesignsLeft > 0) rewards.push({ label: 'Rediseños sin usar', amount: round.redesignsLeft })
    const over = Math.min(BALANCE.reward.maxOverBonus, Math.floor((profit / contract.target - 1) / 0.25))
    if (over > 0) rewards.push({ label: 'Ganancia sobre la meta', amount: over })
    const interest = Math.min(BALANCE.reward.maxInterest, Math.floor(state.credits / 5))
    if (interest > 0) rewards.push({ label: 'Interés por ahorro', amount: interest })
    if (noLossDay && practices.includes('etiquetas')) rewards.push({ label: 'Etiquetas de costos', amount: 2 })
    if (noLossDay && n('budgets')) rewards.push({ label: 'AWS Budgets', amount: 1 })
    if (practices.includes('startup_credits')) rewards.push({ label: 'Créditos de startup', amount: 1 })
  }
  const credits = state.credits + rewards.reduce((sum, r) => sum + r.amount, 0)
  if (practices.includes('startup_credits') && credits >= 10) {
    practices = practices.filter((p) => p !== 'startup_credits')
  }
  const syntheticStacks =
    state.syntheticStacks + (won && !anyCollapse && state.practices.includes('monitoreo_sintetico') ? 1 : 0)
  const forgiven = !won && state.errorBudget > 0 && !isFinalContract(state)

  return {
    ...state,
    phase: 'revision',
    credits,
    practices,
    syntheticStacks,
    totalProfit: state.totalProfit + profit,
    lastBoard: allCards(round.board),
    review: { won, forgiven, grossProfit, auditPenalty, profit, target: contract.target, rewards },
    history: [
      ...state.history,
      { name: contract.name, emoji: contract.emoji, boss: contract.boss, profit, target: contract.target, won },
    ],
  }
}

export function continueAfterReview(state: RunState): RunState {
  const review = state.review
  if (state.phase !== 'revision' || !review) return state
  if (review.won && isFinalContract(state)) return { ...state, phase: 'victoria' }
  if (!review.won && !review.forgiven) return { ...state, phase: 'derrota' }
  const errorBudget = review.won ? state.errorBudget : state.errorBudget - 1
  const next: RunState = { ...state, errorBudget, phase: 'tienda' }
  return { ...next, shop: generateShop(next, 0) }
}

// ---------- Tienda ----------

const RARITY_WEIGHT = { inicial: 6, comun: 6, poco_comun: 3, rara: 1 } as const

function generateShop(state: RunState, rerolls: number): ShopState {
  const rng = rngFor(state.seed, 'shop', state.act, state.contractIndex, rerolls)
  const weighted: CardId[] = CARD_IDS.flatMap((id) => Array<CardId>(RARITY_WEIGHT[CARDS[id].rarity]).fill(id))
  const cardIds: CardId[] = []
  while (cardIds.length < 2) {
    const id = pick(rng, weighted)
    if (!cardIds.includes(id)) cardIds.push(id)
  }
  const available = PRACTICE_IDS.filter((id) => !state.practices.includes(id))
  const practiceIds = shuffle(rng, available).slice(0, 2)

  // Antes del jefe final, la tienda siempre ofrece una contramedida.
  const beforeFinal = state.act === 3 && state.contractIndex === 1
  if (beforeFinal && !cardIds.includes('route53') && !practiceIds.includes('multi_region')) {
    if (!state.practices.includes('multi_region')) practiceIds[0] = 'multi_region'
    else cardIds[0] = 'route53'
  }

  const items: ShopItem[] = [
    ...cardIds.map((cardId): ShopItem => ({
      kind: 'card',
      cardId,
      price: BALANCE.cardPrice[CARDS[cardId].rarity],
      sold: false,
    })),
    ...practiceIds.map((practiceId): ShopItem => ({
      kind: 'practice',
      practiceId,
      price: PRACTICES[practiceId].price,
      sold: false,
    })),
  ]
  const upgrades = UPGRADE_IDS.filter((id) => !state.upgrades.includes(id))
  if (upgrades.length > 0) {
    items.push({ kind: 'upgrade', upgradeId: pick(rng, upgrades), price: UPGRADE_PRICE, sold: false })
  }
  return { items, rerolls, removedCard: false }
}

export function rerollPrice(state: RunState): number {
  return BALANCE.rerollBase + (state.shop?.rerolls ?? 0)
}

export function canBuy(state: RunState, index: number): boolean {
  const item = state.shop?.items[index]
  if (state.phase !== 'tienda' || !item || item.sold || state.credits < item.price) return false
  if (item.kind === 'practice' && state.practices.length >= BALANCE.maxPractices) return false
  return true
}

export function buy(state: RunState, index: number): RunState {
  const shop = state.shop
  const item = shop?.items[index]
  if (!shop || !item || !canBuy(state, index)) return state
  const items = shop.items.map((it, i) => (i === index ? { ...it, sold: true } : it))
  let next: RunState = { ...state, credits: state.credits - item.price, shop: { ...shop, items } }
  if (item.kind === 'card') {
    next = {
      ...next,
      deck: [...next.deck, { uid: `c${next.uidCounter}`, id: item.cardId }],
      uidCounter: next.uidCounter + 1,
    }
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
    credits: state.credits + Math.floor(PRACTICES[practiceId].price / 2),
  }
}

export function canRemoveCard(state: RunState): boolean {
  return (
    state.phase === 'tienda' &&
    !!state.shop &&
    !state.shop.removedCard &&
    state.credits >= BALANCE.removePrice &&
    state.deck.length > 6
  )
}

export function removeCard(state: RunState, uid: string): RunState {
  if (!canRemoveCard(state) || !state.shop) return state
  return {
    ...state,
    deck: state.deck.filter((c) => c.uid !== uid),
    credits: state.credits - BALANCE.removePrice,
    shop: { ...state.shop, removedCard: true },
  }
}

export function reroll(state: RunState): RunState {
  const shop = state.shop
  const price = rerollPrice(state)
  if (state.phase !== 'tienda' || !shop || state.credits < price) return state
  const next: RunState = { ...state, credits: state.credits - price }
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
