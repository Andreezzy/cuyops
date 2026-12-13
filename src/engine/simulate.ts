// Simulación de un día de operación. Función pura y determinista.
import { CARDS, FIXED_COMPUTE, MANAGED } from '../content/cards.ts'
import { BALANCE, BOTS_JUNK } from '../content/world.ts'
import { rngFor } from './rng.ts'
import {
  LAYERS,
  type Board,
  type CardId,
  type CardInstance,
  type ComboId,
  type Contract,
  type DayResult,
  type Modifiers,
  type NoteCode,
  type Pillar,
  type Requirement,
} from './types.ts'

export interface DayContext {
  board: Board
  contract: Contract
  day: number
  mods: Modifiers
  queueIn: number
  seed: string
  isLastDay: boolean
}

export function allCards(board: Board): CardInstance[] {
  return LAYERS.flatMap((layer) => board[layer])
}

export type CardCounter = (id: CardId) => number

export function cardCounter(board: Board): CardCounter {
  const counts = new Map<CardId, number>()
  for (const card of allCards(board)) counts.set(card.id, (counts.get(card.id) ?? 0) + 1)
  return (id) => counts.get(id) ?? 0
}

export function detectCombos(n: CardCounter): ComboId[] {
  const has = (id: CardId) => n(id) > 0
  const combos: ComboId[] = []
  if (has('apigateway') && has('lambda') && has('dynamodb')) combos.push('serverless')
  if (has('cloudfront') && has('s3')) combos.push('estatico')
  if (has('alb') && has('ec2') && has('rds')) combos.push('tres_capas')
  if (has('alb') && has('fargate')) combos.push('contenedores')
  if (has('sqs') && (has('ec2') || has('lambda') || has('fargate'))) combos.push('desacoplado')
  if (has('sns') && has('sqs')) combos.push('fanout')
  if (has('stepfunctions') && n('lambda') >= 2) combos.push('orquestacion')
  if (has('cloudfront') && has('waf')) combos.push('perimetro')
  if (has('cloudwatch') && has('cloudtrail')) combos.push('observabilidad')
  if (has('iam') && has('kms') && has('cloudtrail')) combos.push('cumplimiento')
  return combos
}

export function isRequirementMet(req: Requirement, n: CardCounter, mods: Modifiers): boolean {
  const has = (id: CardId) => n(id) > 0
  switch (req) {
    case 'archivos':
      return has('s3')
    case 'relacional':
      return has('rds')
    case 'global':
      return has('cloudfront')
    case 'usuarios':
      return has('cognito')
    case 'asincrono':
      return has('sqs') || has('eventbridge')
    case 'tiempo_real':
      return has('kinesis')
    case 'analitica':
      return has('s3') && has('athena')
    case 'cumplimiento':
      return has('kms') && has('cloudtrail')
    case 'alta_disponibilidad': {
      const multiAz = mods.practices.includes('multi_az')
      const zonal = has('ec2') || has('rds') || has('elasticache') || (has('fargate') && !has('alb'))
      return !zonal || multiAz
    }
  }
}

interface ComputeUnit {
  id: CardId
  base: number
  max: number
  overCost: number
  fixed: boolean
}

export function simulateDay(ctx: DayContext): DayResult {
  const { board, contract, day, mods, queueIn, seed, isLastDay } = ctx
  const notes: NoteCode[] = []
  const n = cardCounter(board)
  const has = (id: CardId) => n(id) > 0
  const p = (id: Modifiers['practices'][number]) => mods.practices.includes(id)
  const u = (id: Modifiers['upgrades'][number]) => mods.upgrades.includes(id)
  const boss = contract.boss
  const isStatic = contract.kind === 'estatico'

  // ---- Incidentes ----
  const hasCW = has('cloudwatch')
  const azDown = boss === 'falla_az' && (day === 2 || (day === 3 && !hasCW))
  const regionDay = boss === 'region_caida' && (day === 3 || (day === 4 && !hasCW))
  const regionImmune = has('route53') && p('multi_region')
  const regionDown = regionDay && !regionImmune
  if (azDown) notes.push('az_caida')
  if (regionDay) notes.push(regionImmune ? 'region_inmune' : 'region_caida')
  const multiAz = p('multi_az')

  // ---- Demanda ----
  const event = contract.events[day] ?? null
  const demand = contract.demand[day] ?? 0
  if (event === 'campana') notes.push('evento_campana')
  if (event === 'viral') notes.push('evento_viral')
  if (event === 'feriado') notes.push('evento_feriado')
  if (boss === 'black_friday' && (day === 3 || day === 4)) notes.push('black_friday')
  if (boss === 'factura') notes.push('factura')

  const hasALB = has('alb')
  const wafActive = has('waf') && (has('cloudfront') || hasALB || has('apigateway'))
  let junk = 0
  if (event === 'bots') {
    if (wafActive) notes.push('bots_filtrados')
    else {
      junk = BOTS_JUNK
      notes.push('bots')
    }
  }

  // ---- Entrada (CDN) ----
  const edgeShare = has('cloudfront') ? (u('cloudfront_ttl') ? 0.7 : 0.5) : 0
  const edgeServed = demand * edgeShare
  if (edgeServed > 0) notes.push('borde')
  const originDemand = demand * (1 - edgeShare) + queueIn
  const originLoad = originDemand + junk

  // ---- Cómputo ----
  const computeDiscount = (p('savings_plans') ? 0.7 : 1) * (p('graviton') ? 0.8 : 1)
  const capBoost = p('graviton') ? 1.2 : 1
  const units: ComputeUnit[] = []
  const interruptedUids = new Set<string>()
  for (const card of board.computo) {
    if (card.id === 'ec2') {
      const interrupted =
        p('spot') && rngFor(seed, 'spot', contract.act, contract.index, day, card.uid)() < 1 / 6
      if (interrupted) {
        interruptedUids.add(card.uid)
        continue
      }
      if (azDown && !multiAz) continue
      const base = 100 * (u('ec2_nueva_gen') ? 1.5 : 1) * capBoost
      const scales = p('auto_scaling') && hasALB
      units.push({ id: 'ec2', base, max: scales ? base * 3 : base, overCost: 0.2 * computeDiscount, fixed: true })
    } else if (card.id === 'fargate') {
      if (azDown && !hasALB) continue
      const base = 80 * capBoost
      units.push({
        id: 'fargate',
        base,
        max: hasALB ? 240 * capBoost : base,
        overCost: 0.25 * computeDiscount,
        fixed: true,
      })
    } else if (card.id === 'lambda') {
      units.push({
        id: 'lambda',
        base: 0,
        max: (300 + (u('lambda_cuota') ? 300 : 0)) * capBoost,
        overCost: CARDS.lambda.variable * computeDiscount,
        fixed: false,
      })
    }
  }
  if (interruptedUids.size > 0) notes.push('spot_interrumpida')
  // Sin balanceador solo cuenta UNA carta de cómputo de capacidad fija.
  let counted = units
  if (!hasALB) {
    const fixedUnits = units.filter((x) => FIXED_COMPUTE.includes(x.id))
    const best = fixedUnits.reduce<ComputeUnit | null>((a, b) => (a && a.max >= b.max ? a : b), null)
    counted = units.filter((x) => !FIXED_COMPUTE.includes(x.id) || x === best)
  }
  const computeCap = counted.reduce((sum, x) => sum + x.max, 0)

  // ---- Datos ----
  const dynamoProvisioned = u('dynamo_aprovisionada')
  let rdsCap = 0
  let dynamoCap = 0
  for (const card of board.datos) {
    if (card.id === 'rds' && !(azDown && !multiAz)) rdsCap += 120 + (u('rds_replica') ? 100 : 0)
    if (card.id === 'dynamodb') dynamoCap += dynamoProvisioned ? 200 : 400
  }
  const cacheActive = has('elasticache') && !(azDown && !multiAz)
  const cacheMult = cacheActive ? (p('cache_agresiva') ? 3 : 2) : 1
  const hasDb = has('rds') || has('dynamodb')
  const dbCap = (rdsCap + dynamoCap) * cacheMult

  // ---- Capacidad total ----
  const missing = contract.requiredLayers.filter((layer) => board[layer].length === 0)
  let capacity: number
  if (missing.length > 0) {
    notes.push('falta_capa')
    capacity = 0
  } else if (isStatic) {
    if (!has('s3')) notes.push('sin_s3')
    capacity = has('s3') ? Number.POSITIVE_INFINITY : 0
  } else {
    if (!hasDb) notes.push('sin_bd')
    capacity = Math.min(computeCap, hasDb ? dbCap : 0)
  }
  if (regionDown) capacity = 0

  // ---- Colapso ----
  const collapsed =
    !isStatic &&
    capacity > 0 &&
    computeCap > 0 &&
    !has('apigateway') &&
    !has('sqs') &&
    !has('lambda') &&
    originLoad >= BALANCE.collapseFactor * computeCap
  if (collapsed) notes.push('colapso')

  // ---- Atención, cola y pérdidas ----
  const processed = collapsed ? 0 : Math.min(originLoad, capacity)
  const legitShare = originLoad > 0 ? originDemand / originLoad : 0
  let servedOrigin = processed * legitShare
  const excess = Math.max(0, originDemand - servedOrigin)
  let queuedOut = 0
  if (has('sqs') && excess > 0 && !regionDown) {
    if (isLastDay) notes.push('cola_perdida')
    else {
      queuedOut = Math.min(excess, BALANCE.queueCapacity * n('sqs'))
      notes.push('cola')
    }
  }
  let recovered = 0
  if (has('stepfunctions') && capacity > 0 && !collapsed) {
    recovered = (excess - queuedOut) * BALANCE.stepFunctionsRecovery
    if (recovered > 0) notes.push('reintentos')
  }
  const lost = excess - queuedOut - recovered
  servedOrigin += recovered
  const served = edgeServed + servedOrigin
  if (lost > 0.001 && !collapsed && capacity > 0 && !isStatic) {
    notes.push(computeCap <= dbCap ? 'cuello_computo' : 'cuello_datos')
  }

  // ---- Uso del cómputo (fijo primero, luego lo elástico más barato) ----
  let remaining = processed
  const fixedBase = counted.reduce((sum, x) => sum + x.base, 0)
  const fixedUsed = Math.min(remaining, fixedBase)
  remaining -= fixedUsed
  let computeVar = 0
  let lambdaLoad = 0
  for (const unit of [...counted].sort((a, b) => a.overCost - b.overCost)) {
    const room = unit.max - unit.base
    const take = Math.min(remaining, room)
    if (take <= 0) continue
    remaining -= take
    if (unit.id === 'lambda') lambdaLoad += take
    else computeVar += take * unit.overCost
  }
  const freeTier = p('nivel_gratuito') && contract.act === 1 ? 20 : 0
  computeVar += Math.max(0, lambdaLoad - freeTier) * CARDS.lambda.variable * computeDiscount
  const computeUse = fixedBase > 0 ? fixedUsed / fixedBase : 1

  // ---- Uso de datos (RDS primero, luego DynamoDB) ----
  const dbLoad = isStatic ? 0 : processed / cacheMult
  const rdsLoad = Math.min(dbLoad, rdsCap)
  const dynamoLoad = Math.min(Math.max(0, dbLoad - rdsLoad), dynamoCap)
  const rdsUse = rdsCap > 0 ? rdsLoad / rdsCap : 1
  const dynamoUse = dynamoProvisioned && dynamoCap > 0 ? dynamoLoad / dynamoCap : 1

  // ---- Costos ----
  const rightsizing = has('trustedadvisor')
  let fixedCost = 0
  for (const card of allCards(board)) {
    // Las instancias Spot interrumpidas no se cobran.
    if (interruptedUids.has(card.uid)) continue
    let cost = CARDS[card.id].fixed
    if (card.id === 'ec2') {
      cost *= computeDiscount * (p('reservadas') ? 0.5 : 1) * (p('spot') ? 0.3 : 1)
      if (rightsizing && computeUse < BALANCE.rightsizingMaxUse) cost *= 0.5
    } else if (card.id === 'fargate') {
      cost *= computeDiscount
      if (rightsizing && computeUse < BALANCE.rightsizingMaxUse) cost *= 0.5
    } else if (card.id === 'rds') {
      cost = (cost + (u('rds_replica') ? 6 : 0)) * (p('reservadas') ? 0.5 : 1)
      if (rightsizing && rdsUse < BALANCE.rightsizingMaxUse) cost *= 0.5
    } else if (card.id === 'trustedadvisor' && p('soporte_business')) {
      cost = 0
    }
    fixedCost += cost
  }
  if (boss === 'factura') fixedCost *= 1.5

  let varCost = computeVar
  if (has('cloudfront')) varCost += edgeServed * CARDS.cloudfront.variable
  if (has('apigateway')) varCost += servedOrigin * CARDS.apigateway.variable
  if (has('dynamodb')) {
    const rate = CARDS.dynamodb.variable * (dynamoProvisioned ? 0.6 : 1)
    varCost += Math.max(0, dynamoLoad - freeTier) * rate
  }
  if (has('s3')) varCost += served * CARDS.s3.variable * (u('s3_tiering') ? 0.5 : 1)
  if (has('athena')) varCost += served * CARDS.athena.variable
  if (has('sqs')) varCost += Math.max(0, servedOrigin - freeTier) * CARDS.sqs.variable
  if (has('sns')) varCost += servedOrigin * CARDS.sns.variable
  if (has('eventbridge')) varCost += servedOrigin * CARDS.eventbridge.variable
  if (has('stepfunctions')) varCost += servedOrigin * CARDS.stepfunctions.variable
  const cost = fixedCost + varCost

  // ---- Pilares ----
  const pillars = new Set<Pillar>()
  for (const card of allCards(board)) {
    const pillar = CARDS[card.id].pillar
    if (pillar && (card.id !== 'waf' || wafActive)) pillars.add(pillar)
  }
  const gross = served * contract.valuePerK
  if (gross > 0 && cost <= BALANCE.costPillarMaxRatio * gross) pillars.add('costos')
  else if (gross > 0) notes.push('sin_costos')
  const uses: number[] = []
  if (fixedBase > 0) uses.push(computeUse)
  if (rdsCap > 0) uses.push(rdsUse)
  if (dynamoProvisioned && dynamoCap > 0) uses.push(dynamoUse)
  const idle = uses.some((use) => use < BALANCE.sustainabilityMinUse)
  if (!idle && processed > 0) pillars.add('sostenibilidad')
  else if (idle) notes.push('ocioso')

  // ---- Satisfacción ----
  const combos = detectCombos(n)
  const unmet = contract.requirements.filter((req) => !isRequirementMet(req, n, mods))
  if (unmet.length > 0) notes.push('requisito')
  let pillarCount = pillars.size
  if (boss === 'auditoria' && pillars.has('seguridad')) pillarCount += 1
  let bonus = 0
  if (has('iam')) bonus += p('menor_privilegio') ? 0.5 : 0.2
  if (has('sns')) bonus += 0.1 * (n('sqs') + n('lambda'))
  if (has('eventbridge')) bonus += 0.1 * n('lambda')
  if (has('guardduty')) {
    bonus += 0.1 * allCards(board).filter((c) => CARDS[c.id].pillar === 'seguridad').length
  }
  if (has('cloudwatch')) bonus += 0.1 * combos.length
  if (p('responsabilidad')) bonus += 0.1 * allCards(board).filter((c) => MANAGED.includes(c.id)).length
  if (p('mvp') && allCards(board).length <= 4) bonus += 0.8
  if (p('region_cercana')) bonus += 0.2
  if (p('multi_region') && has('route53')) bonus += 0.3
  if (p('devops')) bonus += 0.05 * mods.devopsStacks
  if (p('monitoreo_sintetico')) bonus += 0.1 * mods.syntheticStacks

  let satisfaction =
    1 + BALANCE.pillarBonus * pillarCount + BALANCE.comboBonus * combos.length + bonus
  if (p('eventos') && board.integracion.length >= 2) satisfaction *= 1.5
  if (p('revision_wa') && pillars.size >= 6) satisfaction *= 2
  satisfaction *= BALANCE.unmetFactor ** unmet.length

  // ---- Resultado ----
  const incident = azDown || regionDay
  const revenue = served * contract.valuePerK * satisfaction
  const penalty = incident && p('backup') ? 0 : lost * BALANCE.slaPenaltyPerK
  const profit = revenue - cost - penalty

  return {
    day,
    demand,
    event,
    junk,
    edgeServed,
    originDemand,
    computeCap: isStatic ? Number.POSITIVE_INFINITY : computeCap,
    dbCap: isStatic ? Number.POSITIVE_INFINITY : dbCap,
    capacity,
    collapsed,
    served,
    queuedOut,
    lost,
    recovered,
    fixedCost,
    varCost,
    cost,
    gross,
    pillars: [...pillars],
    combos,
    unmet,
    satisfaction,
    revenue,
    penalty,
    profit,
    notes,
    incident,
  }
}
