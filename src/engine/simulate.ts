// Simulación de un día de operación. Función pura y determinista.
import { CARDS, EC2_CAPACITY, EC2_IDS, FIXED_COMPUTE, MANAGED } from '../content/cards.ts'
import { BALANCE, BOTS_JUNK, DEFAULT_MIX } from '../content/world.ts'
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
  /** El jugador escaló el SLA (días 3–6: pago ×1,5, multas ×3). */
  escalated?: boolean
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
  const hasEc2 = EC2_IDS.some(has)
  if (has('alb') && hasEc2 && has('rds')) combos.push('tres_capas')
  if (has('alb') && has('fargate')) combos.push('contenedores')
  if (has('sqs') && (hasEc2 || has('lambda') || has('fargate'))) combos.push('desacoplado')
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
      return (has('s3') && has('athena')) || has('ec2_i')
    case 'ia':
      return has('ec2_g')
    case 'cumplimiento':
      return has('kms') && has('cloudtrail')
    case 'alta_disponibilidad': {
      const multiAz = mods.practices.includes('multi_az')
      const zonal =
        EC2_IDS.some(has) || has('rds') || has('elasticache') || (has('fargate') && !has('alb'))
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

/** Requisitos vigentes ese día (incluye el agregado por «Cambio de requisitos»). */
export function requirementsOn(contract: Contract, day: number): Requirement[] {
  const extra = contract.condition === 'cambio_requisitos' ? contract.extraRequirement : null
  return extra && day >= contract.conditionDay ? [...contract.requirements, extra] : contract.requirements
}

function withoutCard(board: Board, id: CardId): Board {
  const next = { ...board }
  for (const layer of LAYERS) next[layer] = board[layer].filter((c) => c.id !== id)
  return next
}

export function simulateDay(ctx: DayContext): DayResult {
  const { contract, day, mods, queueIn, seed, isLastDay } = ctx
  const notes: NoteCode[] = []
  const cond = contract.condition
  const condDay = contract.conditionDay
  // Incidente de servicio: ese día el servicio afectado no existe.
  const incidentToday = cond === 'incidente_servicio' && day === condDay && contract.conditionTarget !== null
  const board =
    incidentToday && contract.conditionTarget ? withoutCard(ctx.board, contract.conditionTarget) : ctx.board
  if (incidentToday && contract.conditionTarget && cardCounter(ctx.board)(contract.conditionTarget) > 0) {
    notes.push('cond_incidente')
  }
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

  // ---- Demanda por tipo de tráfico ----
  const event = contract.events[day] ?? null
  const demand = contract.demand[day] ?? 0
  if (event === 'campana') notes.push('evento_campana')
  if (event === 'viral') notes.push('evento_viral')
  if (event === 'feriado') notes.push('evento_feriado')
  if (boss === 'black_friday' && (day === 3 || day === 4)) notes.push('black_friday')
  if (boss === 'factura') notes.push('factura')

  const hasALB = has('alb')
  const wafActive = has('waf') && (has('cloudfront') || hasALB || has('apigateway'))
  const mix = contract.mix ?? DEFAULT_MIX
  const reads = demand * mix.reads
  const writes = demand * mix.writes
  // Bots: los del perfil del cliente + evento «Bots» + ataque DDoS.
  let extraBots = 0
  if (event === 'bots') extraBots += BOTS_JUNK
  if (cond === 'ddos' && (day === condDay || day === condDay + 1)) {
    extraBots += 200
    notes.push(wafActive ? 'cond_mitigada' : 'cond_ddos')
  }
  const bots = demand * mix.bots + extraBots
  const botsBlocked = wafActive ? bots : 0
  if (bots > 0.5) notes.push(wafActive ? 'bots_filtrados' : 'bots')

  // ---- Entrada (CDN): CloudFront sirve lecturas desde caché; las escrituras siempre pasan ----
  const edgeShare = has('cloudfront') ? (u('cloudfront_ttl') ? 0.7 : 0.5) : 0
  const edgeReads = reads * edgeShare
  const edgeBots = (bots - botsBlocked) * edgeShare
  const edgeServed = edgeReads
  if (edgeReads > 0) notes.push('borde')
  const readsO = reads - edgeReads
  const writesO = writes + queueIn
  const botsO = bots - botsBlocked - edgeBots
  const originDemand = readsO + writesO
  const originLoad = originDemand + botsO

  // ---- Cómputo ----
  const computeDiscount = (p('savings_plans') ? 0.7 : 1) * (p('graviton') ? 0.8 : 1)
  const capBoost = p('graviton') ? 1.2 : 1
  const units: ComputeUnit[] = []
  const interruptedUids = new Set<string>()
  const prevOrigin = day > 0 ? (contract.demand[day - 1] ?? 0) * (1 - edgeShare) : 0
  const lambdaBase = cond === 'cuota_concurrencia' ? 100 : 300
  for (const card of board.computo) {
    if (EC2_IDS.includes(card.id)) {
      const interrupted =
        p('spot') && rngFor(seed, 'spot', contract.act, contract.index, day, card.uid)() < 1 / 6
      if (interrupted) {
        interruptedUids.add(card.uid)
        continue
      }
      if (azDown && !multiAz) continue
      let raw = EC2_CAPACITY[card.id] ?? 100
      if (card.id === 'ec2_t' && prevOrigin > 60) {
        raw = 40
        if (!notes.includes('sin_creditos_cpu')) notes.push('sin_creditos_cpu')
      }
      const base = raw * (u('ec2_nueva_gen') ? 1.5 : 1) * capBoost
      const scales = p('auto_scaling') && hasALB
      units.push({ id: card.id, base, max: scales ? base * 3 : base, overCost: 0.2 * computeDiscount, fixed: true })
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
        max: (lambdaBase + (u('lambda_cuota') ? 300 : 0)) * capBoost,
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
  let computeCap = counted.reduce((sum, x) => sum + x.max, 0)
  // Despliegue defectuoso: sin rollback, el cómputo deja de responder ese día.
  if (cond === 'despliegue_defectuoso' && day === condDay && computeCap > 0) {
    if (has('codedeploy') || p('iac')) notes.push('cond_mitigada')
    else {
      computeCap = 0
      counted = []
      notes.push('cond_despliegue')
    }
  }

  // ---- Datos ----
  const dynamoProvisioned = u('dynamo_aprovisionada')
  let rdsCap = 0
  let dynamoCap = 0
  const rdsMaintenance = cond === 'mantenimiento_rds' && day === condDay && has('rds')
  for (const card of board.datos) {
    if (card.id === 'rds' && !(azDown && !multiAz) && !(rdsMaintenance && !multiAz)) {
      rdsCap += 120 + (u('rds_replica') ? 100 : 0)
    }
    if (card.id === 'dynamodb') dynamoCap += dynamoProvisioned ? 200 : 400
  }
  if (rdsMaintenance) notes.push(multiAz ? 'cond_mitigada' : 'cond_mantenimiento')
  if (cond === 'conexiones_agotadas' && has('lambda') && has('rds')) {
    if (has('rds_proxy')) {
      if (day === 0) notes.push('cond_mitigada')
    } else {
      rdsCap *= 0.5
      notes.push('cond_conexiones')
    }
  }
  if (cond === 'particion_caliente' && has('dynamodb')) {
    if (has('elasticache')) {
      if (day === 0) notes.push('cond_mitigada')
    } else {
      dynamoCap *= 0.4
      notes.push('cond_particion')
    }
  }
  // ElastiCache absorbe lecturas (no escrituras) antes de la base de datos.
  const cacheActive = has('elasticache') && !(azDown && !multiAz)
  const cacheHit = cacheActive ? (p('cache_agresiva') ? 0.8 : 0.6) : 0
  const ec2rMult = board.computo.some((c) => c.id === 'ec2_r') && !(azDown && !multiAz) ? 1.5 : 1
  const hasDb = has('rds') || has('dynamodb')
  const dbCap = (rdsCap + dynamoCap) * ec2rMult

  // ---- ¿Hay servicio? ----
  const missing = contract.requiredLayers.filter((layer) => board[layer].length === 0)
  let serviceUp = true
  if (missing.length > 0) {
    notes.push('falta_capa')
    serviceUp = false
  } else if (isStatic) {
    if (!has('s3')) {
      notes.push('sin_s3')
      serviceUp = false
    }
  } else if (!hasDb) {
    notes.push('sin_bd')
    serviceUp = false
  }
  if (regionDown) serviceUp = false

  // ---- Colapso ----
  const collapsed =
    !isStatic &&
    serviceUp &&
    computeCap > 0 &&
    !has('apigateway') &&
    !has('sqs') &&
    !has('lambda') &&
    originLoad >= BALANCE.collapseFactor * computeCap
  if (collapsed) notes.push('colapso')

  // ---- Cómputo procesa todo lo que llega (bots incluidos) ----
  let processed = 0
  if (serviceUp && !collapsed) processed = isStatic ? originLoad : Math.min(originLoad, computeCap)
  const share = (x: number) => (originLoad > 0 ? x / originLoad : 0)
  const pReads = processed * share(readsO)
  const pWrites = processed * share(writesO)
  const pBots = processed * share(botsO)

  // ---- Datos: la caché absorbe lecturas; las escrituras siempre llegan a la base ----
  const cacheReads = isStatic ? 0 : (pReads + pBots) * cacheHit
  if (cacheReads > 0.5) notes.push('cache_lecturas')
  const dbNeed = isStatic ? 0 : (pReads + pBots) * (1 - cacheHit) + pWrites
  const dbFactor = dbNeed > 0 ? Math.min(1, dbCap / dbNeed) : 1
  const servedReads = pReads * dbFactor
  const servedWrites = pWrites * dbFactor
  if (pBots > 0.5) notes.push('bots_cobrados')
  // Capacidad efectiva (solo para mostrar): cuántas solicitudes legítimas soporta hoy.
  const dbPerRequest = originLoad > 0 ? dbNeed / Math.max(processed, 1e-9) : 1
  const capacity = !serviceUp
    ? 0
    : isStatic
      ? Number.POSITIVE_INFINITY
      : Math.min(computeCap, dbPerRequest > 0 ? dbCap / dbPerRequest : Number.POSITIVE_INFINITY)

  // ---- Cola y pérdidas: SQS solo puede guardar escrituras ----
  const lostReads = Math.max(0, readsO - servedReads)
  const excessWrites = Math.max(0, writesO - servedWrites)
  let queuedOut = 0
  if (has('sqs') && excessWrites > 0 && !regionDown) {
    if (isLastDay) notes.push('cola_perdida')
    else {
      queuedOut = Math.min(excessWrites, BALANCE.queueCapacity * n('sqs'))
      notes.push('cola')
    }
  }
  let recovered = 0
  const unqueued = lostReads + excessWrites - queuedOut
  if (has('stepfunctions') && serviceUp && !collapsed) {
    recovered = unqueued * BALANCE.stepFunctionsRecovery
    if (recovered > 0.5) notes.push('reintentos')
  }
  const lost = Math.max(0, unqueued - recovered)
  const servedOrigin = servedReads + servedWrites + recovered
  const served = edgeServed + servedOrigin
  if (lost > 0.5 && !collapsed && serviceUp && !isStatic) {
    const computeLimited = processed < originLoad - 0.5
    notes.push(computeLimited ? 'cuello_computo' : 'cuello_datos')
    if (cond === 'cuota_concurrencia' && has('lambda') && computeLimited) notes.push('cond_cuota')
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
  const dbLoad = dbNeed * dbFactor
  const rdsLoad = Math.min(dbLoad, rdsCap * ec2rMult)
  const dynamoLoad = Math.min(Math.max(0, dbLoad - rdsLoad), dynamoCap * ec2rMult)
  const rdsUse = rdsCap > 0 ? rdsLoad / (rdsCap * ec2rMult) : 1
  const dynamoUse = dynamoProvisioned && dynamoCap > 0 ? dynamoLoad / (dynamoCap * ec2rMult) : 1

  // ---- Costos ----
  const rightsizing = has('trustedadvisor')
  let fixedCost = 0
  for (const card of allCards(board)) {
    // Las instancias Spot interrumpidas no se cobran.
    if (interruptedUids.has(card.uid)) continue
    let cost = CARDS[card.id].fixed
    if (EC2_IDS.includes(card.id)) {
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
  if (has('cloudfront')) varCost += (edgeReads + edgeBots) * CARDS.cloudfront.variable
  // API Gateway cobra cada solicitud procesada, también las de bots.
  if (has('apigateway')) varCost += processed * CARDS.apigateway.variable
  if (has('dynamodb')) {
    const rate = CARDS.dynamodb.variable * (dynamoProvisioned ? 0.6 : 1)
    varCost += Math.max(0, dynamoLoad - freeTier) * rate
  }
  if (has('s3')) {
    let s3Mult = (u('s3_tiering') ? 0.5 : 1) * (has('glacier') ? 0.5 : 1)
    if (cond === 'avalancha_fotos') {
      if (has('glacier') || u('s3_tiering')) {
        if (day === 0) notes.push('cond_mitigada')
      } else {
        s3Mult *= 4
        notes.push('cond_fotos')
      }
    }
    // El almacenamiento de fotos pesa: la avalancha cobra además $0,05 por mil.
    varCost += served * CARDS.s3.variable * s3Mult + (cond === 'avalancha_fotos' && s3Mult >= 4 ? served * 0.05 : 0)
  }
  if (has('athena')) varCost += served * CARDS.athena.variable
  if (has('sqs')) varCost += Math.max(0, servedWrites + queuedOut - freeTier) * CARDS.sqs.variable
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
  const escalatedToday = ctx.escalated === true && day >= 2
  const valuePerK = contract.valuePerK * (escalatedToday ? BALANCE.slaPayMult : 1)
  const gross = served * valuePerK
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
  const reqs = requirementsOn(contract, day)
  const unmet = reqs.filter((req) => !isRequirementMet(req, n, mods))
  if (cond === 'cambio_requisitos' && day === condDay && contract.extraRequirement) notes.push('cond_requisito')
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
  if (has('rds_proxy') && has('lambda') && has('rds')) bonus += 0.2
  if (cond === 'arranques_frio' && has('lambda')) {
    bonus -= 0.3 * n('lambda')
    notes.push('cond_frio')
  }
  if (p('multi_region') && has('route53')) bonus += 0.3
  if (p('devops')) bonus += 0.05 * mods.devopsStacks
  if (p('monitoreo_sintetico')) bonus += 0.1 * mods.syntheticStacks
  if (mods.debtPenalty > 0) {
    bonus -= mods.debtPenalty
    notes.push('deuda_en_mano')
  }

  let satisfaction =
    1 + BALANCE.pillarBonus * pillarCount + BALANCE.comboBonus * combos.length + bonus
  if (p('eventos') && board.integracion.length >= 2) satisfaction *= 1.5
  if (p('revision_wa') && pillars.size >= 6) satisfaction *= 2
  satisfaction *= BALANCE.unmetFactor ** unmet.length

  // ---- Resultado ----
  const incident = azDown || regionDay
  const revenue = served * valuePerK * satisfaction
  const penaltyMult = escalatedToday ? BALANCE.slaPenaltyMult : 1
  const penalty = incident && p('backup') ? 0 : lost * BALANCE.slaPenaltyPerK * penaltyMult
  const profit = revenue - cost - penalty

  return {
    day,
    demand,
    event,
    junk: extraBots,
    reads,
    writes,
    bots,
    botsBlocked,
    edgeReads,
    cacheReads,
    servedReads,
    servedWrites,
    botsProcessed: pBots,
    escalated: escalatedToday,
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
