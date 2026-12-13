// Simulación de un día de operación. Función pura y determinista.
import { CARDS, EC2_CAPACITY, EC2_IDS, FIXED_COMPUTE, MANAGED } from '../content/cards.ts'
import { CONFIGS, classOf, configCost, effectiveId } from '../content/configs.ts'
import { INCIDENTS } from '../content/incidents.ts'
import { BALANCE, DEFAULT_MIX } from '../content/world.ts'
import { isZonal, resolveIncident } from './incidents.ts'
import { rngFor } from './rng.ts'
import {
  LAYERS,
  type Board,
  type CardId,
  type CardInstance,
  type ComboId,
  type ConfigId,
  type Contract,
  type DayResult,
  type IncidentOutcome,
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
  /** Vista previa: el evento sorpresa del día no se conoce todavía. */
  hideIncident?: boolean
}

export function allCards(board: Board): CardInstance[] {
  return LAYERS.flatMap((layer) => board[layer])
}

/** El tablero con cada carta convertida en el servicio que representa (EC2 + tipo c = EC2 c). */
export function effectiveBoard(board: Board): Board {
  const next = { ...board }
  for (const layer of LAYERS) {
    next[layer] = board[layer].map((c) => {
      const id = effectiveId(c.id, c.cfg)
      return id === c.id ? c : { ...c, id }
    })
  }
  return next
}

export type CardCounter = (id: CardId) => number

export function cardCounter(board: Board): CardCounter {
  const counts = new Map<CardId, number>()
  for (const card of allCards(board)) counts.set(card.id, (counts.get(card.id) ?? 0) + 1)
  return (id) => counts.get(id) ?? 0
}

const hasCfg = (card: CardInstance, cfg: ConfigId) => card.cfg?.includes(cfg) ?? false

export function detectCombos(n: CardCounter): ComboId[] {
  const has = (id: CardId) => n(id) > 0
  const combos: ComboId[] = []
  if (has('apigateway') && has('lambda') && has('dynamodb')) combos.push('serverless')
  if (has('cloudfront') && has('s3')) combos.push('estatico')
  const hasEc2 = EC2_IDS.some(has)
  if (has('alb') && hasEc2 && (has('rds') || has('aurora'))) combos.push('tres_capas')
  if (has('alb') && (has('fargate') || has('eks'))) combos.push('contenedores')
  if (has('sqs') && (hasEc2 || has('lambda') || has('fargate') || has('eks'))) combos.push('desacoplado')
  if (has('sns') && has('sqs')) combos.push('fanout')
  if (has('stepfunctions') && n('lambda') >= 2) combos.push('orquestacion')
  if (has('cloudfront') && has('waf')) combos.push('perimetro')
  if (has('cloudwatch') && has('cloudtrail')) combos.push('observabilidad')
  if (has('iam') && has('kms') && has('cloudtrail')) combos.push('cumplimiento')
  return combos
}

/** ¿El tablero (ya efectivo) cumple el requisito? */
export function isRequirementMet(req: Requirement, board: Board): boolean {
  const n = cardCounter(board)
  const has = (id: CardId) => n(id) > 0
  switch (req) {
    case 'archivos':
      return has('s3')
    case 'relacional':
      return has('rds') || has('aurora')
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
      return has('ec2_g') || has('bedrock')
    case 'busqueda':
      return has('opensearch')
    case 'correos':
      return has('ses')
    case 'cumplimiento':
      return has('kms') && has('cloudtrail')
    case 'alta_disponibilidad':
      return allCards(board)
        .filter((c) => isZonal(c, board))
        .every((c) => c.id !== 'fargate' && c.id !== 'eks' && hasCfg(c, 'multi_az'))
  }
}

interface ComputeUnit {
  id: CardId
  base: number
  max: number
  overCost: number
}

/** Requisitos vigentes ese día (incluye el agregado por «Cambio de requisitos»). */
export function requirementsOn(contract: Contract, day: number): Requirement[] {
  const extra = contract.condition === 'cambio_requisitos' ? contract.extraRequirement : null
  return extra && day >= contract.conditionDay ? [...contract.requirements, extra] : contract.requirements
}

function withoutUids(board: Board, uids: Set<string>): Board {
  const next = { ...board }
  for (const layer of LAYERS) next[layer] = board[layer].filter((c) => !uids.has(c.uid))
  return next
}

/** El servicio más repetido del tablero (desempata por costo fijo). Para «Venció tu descuento». */
function mostRepeated(cards: CardInstance[]): CardId | null {
  const counts = new Map<CardId, number>()
  for (const c of cards) counts.set(c.id, (counts.get(c.id) ?? 0) + 1)
  let best: CardId | null = null
  for (const [id, count] of counts) {
    const bestCount = best ? (counts.get(best) ?? 0) : -1
    if (count > bestCount || (count === bestCount && best && CARDS[id].fixed > CARDS[best].fixed)) best = id
  }
  return best
}

export function simulateDay(ctx: DayContext): DayResult {
  const { contract, day, mods, queueIn, seed, isLastDay } = ctx
  const notes: NoteCode[] = []
  const cond = contract.condition
  const condDay = contract.conditionDay
  const p = (id: Modifiers['practices'][number]) => mods.practices.includes(id)
  const u = (id: Modifiers['upgrades'][number]) => mods.upgrades.includes(id)
  const t = (id: Modifiers['team'][number]) => mods.team.includes(id)
  const boss = contract.boss
  const isStatic = contract.kind === 'estatico'
  const fullBoard = effectiveBoard(ctx.board)

  // ---- Evento sorpresa ----
  const incidentId = ctx.hideIncident ? null : (contract.incidents?.[day] ?? null)
  const impact = resolveIncident(incidentId, fullBoard, {
    act: contract.act,
    seed,
    contractIndex: contract.index,
    day,
    practices: mods.practices,
  })
  // La Paranoica de seguridad reduce a la mitad el daño de los eventos de seguridad.
  if (t('paranoica') && incidentId && INCIDENTS[incidentId].domain === 'seguridad' && impact.outcome === 'golpe') {
    impact.fine = Math.round(impact.fine * 0.5)
    impact.satDelta *= 0.5
  }
  // El Pasante con acceso root: sin IAM, cada día puede filtrar algo.
  if (t('pasante_root') && !ctx.hideIncident && !allCards(fullBoard).some((c) => c.id === 'iam')) {
    if (rngFor(seed, 'root', contract.act, contract.index, day)() < 0.1) {
      impact.fine += BALANCE.incidentFine * contract.act
      impact.satDelta -= 0.3
      notes.push('equipo_root')
    }
  }
  // S3 One Zone-IA vive en una sola zona: si cae una AZ (evento o jefe), deja de responder.
  const bossAzEarly =
    contract.boss === 'falla_az' && (day === 2 || (day === 3 && !allCards(fullBoard).some((c) => c.id === 'cloudwatch')))
  const oneZone = fullBoard.datos.filter((c) => c.id === 's3' && classOf(c.cfg) === 's3_onezone')
  if ((impact.azDown || bossAzEarly) && oneZone.length > 0) {
    for (const c of oneZone) impact.removeUids.add(c.uid)
    notes.push('s3_zona')
  }
  const board = impact.removeUids.size > 0 ? withoutUids(fullBoard, impact.removeUids) : fullBoard
  const cards = allCards(board)
  const n = cardCounter(board)
  const has = (id: CardId) => n(id) > 0
  const anyCfg = (cfg: ConfigId) => cards.some((c) => hasCfg(c, cfg))

  // ---- Incidentes de jefe y de zona ----
  const hasCW = has('cloudwatch')
  const bossAz = boss === 'falla_az' && (day === 2 || (day === 3 && !hasCW))
  const azDown = bossAz || impact.azDown
  const regionDay = boss === 'region_caida' && (day === 3 || (day === 4 && !hasCW))
  const regionImmune =
    has('route53') &&
    (p('multi_region') || anyCfg('tablas_globales') || (isStatic && anyCfg('replicacion')))
  const regionDown = regionDay && !regionImmune
  if (azDown) notes.push('az_caida')
  if (regionDay) notes.push(regionImmune ? 'region_inmune' : 'region_caida')
  const alive = (c: CardInstance) => !azDown || hasCfg(c, 'multi_az')

  // ---- Demanda por tipo de tráfico ----
  const event = contract.events[day] ?? null
  const demand = (contract.demand[day] ?? 0) * impact.demandMult
  if (event === 'campana') notes.push('evento_campana')
  if (event === 'viral') notes.push('evento_viral')
  if (event === 'feriado') notes.push('evento_feriado')
  if (boss === 'black_friday' && (day === 3 || day === 4)) notes.push('black_friday')
  if (boss === 'factura') notes.push('factura')

  const hasALB = has('alb')
  const wafActive = (has('waf') && (has('cloudfront') || hasALB || has('apigateway'))) || has('shield')
  const baseMix = contract.mix ?? DEFAULT_MIX
  const mix = boss === 'mundo_reves' ? { reads: baseMix.writes, writes: baseMix.reads, bots: baseMix.bots } : baseMix
  if (boss === 'mundo_reves') notes.push('jefe_reves')
  const reads = demand * mix.reads
  const writes = demand * mix.writes
  const extraBots = impact.extraBots
  const bots = demand * mix.bots + extraBots
  const botsBlocked = wafActive ? bots : 0
  if (bots > 0.5) notes.push(wafActive ? 'bots_filtrados' : 'bots')

  // ---- Entrada: CloudFront y la caché de API Gateway sirven lecturas; las escrituras siempre pasan ----
  const cfShare = has('cloudfront') ? (u('cloudfront_ttl') ? 0.7 : 0.5) : 0
  const apiShare = has('apigateway') && anyCfg('cache_api') ? 0.3 : 0
  const cfReads = reads * cfShare
  const edgeReads = cfReads + (reads - cfReads) * apiShare
  const edgeBots = (bots - botsBlocked) * cfShare
  const edgeServed = edgeReads
  if (edgeReads > 0) notes.push('borde')
  const readsO = reads - edgeReads
  const writesO = writes + (impact.queueBlocked ? 0 : queueIn)
  const botsO = bots - botsBlocked - edgeBots
  const originDemand = readsO + writesO
  const originLoad = originDemand + botsO

  // ---- Cómputo ----
  const computeDiscount = (p('savings_plans') ? 0.7 : 1) * (p('graviton') ? 0.8 : 1)
  const capBoost = p('graviton') ? 1.2 : 1
  const units: ComputeUnit[] = []
  // Lambda: Graviton es su propia clase (arm64); la práctica Graviton solo afecta a EC2 y Fargate.
  const lambdas = board.computo.filter((c) => c.id === 'lambda')
  const armShare = lambdas.length > 0 ? lambdas.filter((c) => classOf(c.cfg) === 'lambda_arm').length / lambdas.length : 0
  const lambdaDiscount = (p('savings_plans') ? 0.7 : 1) * (1 - 0.2 * armShare)
  const lambdaBase = cond === 'cuota_concurrencia' ? 100 : 300
  for (const card of board.computo) {
    if (EC2_IDS.includes(card.id)) {
      if (!alive(card)) continue
      const raw = EC2_CAPACITY[card.id] ?? 100
      const base = raw * (u('ec2_nueva_gen') ? 1.5 : 1) * capBoost
      const scales = hasCfg(card, 'auto_scaling') && hasALB
      units.push({ id: card.id, base, max: scales ? base * 3 : base, overCost: 0.2 * computeDiscount })
    } else if (card.id === 'fargate') {
      if (azDown && !hasALB) continue
      const base = 80 * capBoost
      units.push({ id: 'fargate', base, max: hasALB ? 240 * capBoost : base, overCost: 0.25 * computeDiscount })
    } else if (card.id === 'eks') {
      // Kubernetes: los pods se reparten en nodos de varias AZ detrás del ALB.
      if (azDown && !hasALB) continue
      const base = 150 * capBoost
      units.push({ id: 'eks', base, max: hasALB ? 450 * capBoost : base, overCost: 0.15 * computeDiscount })
    } else if (card.id === 'lambda') {
      units.push({
        id: 'lambda',
        base: 0,
        max: lambdaBase + (u('lambda_cuota') ? 300 : 0),
        overCost: CARDS.lambda.variable * lambdaDiscount,
      })
    }
  }
  // Sin balanceador solo cuenta UNA carta de cómputo de capacidad fija.
  let counted = units
  if (!hasALB) {
    const fixedUnits = units.filter((x) => FIXED_COMPUTE.includes(x.id))
    const best = fixedUnits.reduce<ComputeUnit | null>((a, b) => (a && a.max >= b.max ? a : b), null)
    counted = units.filter((x) => !FIXED_COMPUTE.includes(x.id) || x === best)
  }
  if (impact.computeZero) counted = []
  const computeCap = counted.reduce((sum, x) => sum + x.max, 0)

  // ---- Datos ----
  const dynamoProvisioned = board.datos.some((c) => c.id === 'dynamodb' && classOf(c.cfg) === 'ddb_aprov')
  let rdsCap = 0
  let dynamoCap = 0
  const rdsMaintenance = cond === 'mantenimiento_rds' && day === condDay && has('rds')
  for (const card of board.datos) {
    if (card.id === 'rds' && alive(card) && !(rdsMaintenance && !hasCfg(card, 'multi_az'))) {
      const base = classOf(card.cfg) === 'rds_r' ? 220 : 120
      rdsCap += base + (hasCfg(card, 'replica') ? 100 : 0)
    }
    if (card.id === 'dynamodb') dynamoCap += classOf(card.cfg) === 'ddb_aprov' ? 200 : 400
  }
  rdsCap *= impact.dbFactor.rds
  // Aurora: 6 copias en 3 AZ, sobrevive a la caída de una zona y al mantenimiento sin configurar nada.
  // Serverless v2 escala hasta 400k y se cobra por uso.
  const auroras = board.datos.filter((c) => c.id === 'aurora')
  const auroraServerlessCap =
    auroras.filter((c) => classOf(c.cfg) === 'aurora_sv2').length * 400 * impact.dbFactor.aurora
  const auroraCap = auroras.filter((c) => classOf(c.cfg) !== 'aurora_sv2').length * 300 * impact.dbFactor.aurora
  rdsCap += auroraCap + auroraServerlessCap
  dynamoCap *= impact.dbFactor.dynamodb
  if (rdsMaintenance) {
    notes.push(board.datos.some((c) => c.id === 'rds' && hasCfg(c, 'multi_az')) ? 'cond_mitigada' : 'cond_mantenimiento')
  }
  if (cond === 'conexiones_agotadas' && has('lambda') && (has('rds') || has('aurora'))) {
    if (has('rds_proxy') || anyCfg('proxy')) {
      if (day === 0) notes.push('cond_mitigada')
    } else {
      rdsCap *= 0.5
      notes.push('cond_conexiones')
    }
  }
  if (cond === 'particion_caliente' && has('dynamodb')) {
    if (has('elasticache') || anyCfg('sharding') || anyCfg('dax')) {
      if (day === 0) notes.push('cond_mitigada')
    } else {
      dynamoCap *= 0.4
      notes.push('cond_particion')
    }
  }
  // ElastiCache o DAX absorben lecturas (no escrituras) antes de la base de datos.
  const cacheActive =
    board.datos.some((c) => c.id === 'elasticache' && alive(c)) ||
    board.datos.some((c) => c.id === 'dynamodb' && hasCfg(c, 'dax'))
  // OpenSearch responde las búsquedas (una parte de las lecturas) antes de la base de datos.
  const searchHit = has('opensearch') ? 0.2 : 0
  const cacheHit = 1 - (1 - (cacheActive ? (p('cache_agresiva') ? 0.8 : 0.6) : 0)) * (1 - searchHit)
  const ec2rMult = board.computo.some((c) => c.id === 'ec2_r' && alive(c)) ? 1.5 : 1
  const hasDb = has('rds') || has('dynamodb') || has('aurora')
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
  if (serviceUp && !isStatic && board.borde.length === 0) notes.push('expuesto')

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
  const s3Class = classOf(board.datos.find((c) => c.id === 's3')?.cfg)
  const staticCap = s3Class === 's3_glacier' ? 20 : Number.POSITIVE_INFINITY
  if (serviceUp && !collapsed) processed = isStatic ? Math.min(originLoad, staticCap) : Math.min(originLoad, computeCap)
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
  const dbPerRequest = originLoad > 0 ? dbNeed / Math.max(processed, 1e-9) : 1
  const capacity = !serviceUp
    ? 0
    : isStatic
      ? Number.POSITIVE_INFINITY
      : Math.min(computeCap, dbPerRequest > 0 ? dbCap / dbPerRequest : Number.POSITIVE_INFINITY)

  // ---- Cola y pérdidas: SQS solo puede guardar escrituras ----
  const lostReads = Math.max(0, readsO - servedReads)
  const excessWrites = Math.max(0, writesO - servedWrites)
  const lostQueue = impact.queueBlocked ? queueIn : 0
  let queuedOut = 0
  if (has('sqs') && excessWrites > 0 && !regionDown && !impact.queueBlocked) {
    if (isLastDay) notes.push('cola_perdida')
    else {
      const perQueue = BALANCE.queueCapacity * (anyCfg('fifo') ? 0.5 : 1)
      queuedOut = Math.min(excessWrites, perQueue * n('sqs'))
      notes.push('cola')
    }
  }
  let recovered = 0
  const unqueued = lostReads + excessWrites - queuedOut
  if (has('stepfunctions') && serviceUp && !collapsed) {
    recovered = unqueued * BALANCE.stepFunctionsRecovery
    if (recovered > 0.5) notes.push('reintentos')
  }
  const lost = Math.max(0, unqueued - recovered) + lostQueue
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
    else computeVar += take * unit.overCost * impact.computeCostMult
  }
  const freeTier = p('nivel_gratuito') && contract.act === 1 ? 20 : 0
  computeVar +=
    Math.max(0, lambdaLoad - freeTier) * CARDS.lambda.variable * lambdaDiscount * impact.lambdaCostMult
  const computeUse = fixedBase > 0 ? fixedUsed / fixedBase : 1

  // ---- Uso de datos (RDS primero, luego DynamoDB) ----
  const dbLoad = dbNeed * dbFactor
  const rdsLoad = Math.min(dbLoad, rdsCap * ec2rMult)
  const dynamoLoad = Math.min(Math.max(0, dbLoad - rdsLoad), dynamoCap * ec2rMult)
  const rdsUse = rdsCap > 0 ? rdsLoad / (rdsCap * ec2rMult) : 1
  const dynamoUse = dynamoProvisioned && dynamoCap > 0 ? dynamoLoad / (dynamoCap * ec2rMult) : 1

  // ---- Costos ----
  const rightsizing = has('trustedadvisor')
  const optimizer = has('compute_optimizer') && computeUse < 0.7
  const expensive = boss === 'savings_vencido' ? mostRepeated(cards) : null
  if (expensive) notes.push('jefe_savings')
  let fixedCost = 0
  for (const card of cards) {
    // Algunas clases reemplazan el costo fijo de la carta (db.t cuesta $7 en vez de $15).
    const cls = classOf(card.cfg)
    let cost = (cls ? CONFIGS[cls].fixedOverride : undefined) ?? CARDS[card.id].fixed
    if (EC2_IDS.includes(card.id)) {
      cost *= computeDiscount * (p('reservadas') ? 0.5 : 1) * (hasCfg(card, 'spot') ? 0.3 : 1)
      if (rightsizing && computeUse < BALANCE.rightsizingMaxUse) cost *= 0.5
      if (optimizer) cost *= 0.75
      cost *= impact.computeCostMult
    } else if (card.id === 'fargate' || card.id === 'eks') {
      cost *= computeDiscount * impact.computeCostMult
      if (rightsizing && computeUse < BALANCE.rightsizingMaxUse) cost *= 0.5
      if (optimizer) cost *= 0.75
    } else if (card.id === 'rds' || card.id === 'aurora') {
      cost *= p('reservadas') ? 0.5 : 1
      if (rightsizing && rdsUse < BALANCE.rightsizingMaxUse) cost *= 0.5
    } else if (card.id === 'trustedadvisor' && p('soporte_business')) {
      cost = 0
    }
    if (card.id === expensive) cost *= 3
    fixedCost += cost + configCost(card.cfg)
  }
  // Rendimiento ampliable en modo ilimitado: por encima de la base se pagan créditos excedentes.
  const fixedCount = counted.filter((x) => FIXED_COMPUTE.includes(x.id)).length
  const perServer = fixedCount > 0 ? fixedUsed / fixedCount : 0
  const tServers = counted.filter((x) => x.id === 'ec2_t').length
  if (tServers > 0 && perServer > BALANCE.burstBaseline) {
    fixedCost += BALANCE.burstSurplusEc2 * tServers
    notes.push('sin_creditos_cpu')
  }
  const rdsCards = board.datos.filter((c) => c.id === 'rds' && alive(c))
  const tDatabases = rdsCards.filter((c) => classOf(c.cfg) === 'rds_t').length
  const perDatabase = rdsCards.length > 0 ? Math.min(rdsLoad, rdsCap * ec2rMult) / rdsCards.length : 0
  if (tDatabases > 0 && perDatabase > BALANCE.burstBaseline) {
    fixedCost += BALANCE.burstSurplusRds * tDatabases
    notes.push('rds_sin_creditos')
  }
  if (boss === 'factura') fixedCost *= 1.5
  if (t('microservicios')) fixedCost *= 1.1

  let varCost = computeVar
  if (has('cloudfront')) varCost += (cfReads + edgeBots) * CARDS.cloudfront.variable
  // API Gateway cobra cada solicitud procesada, también las de bots.
  if (has('apigateway')) varCost += processed * CARDS.apigateway.variable
  if (has('dynamodb')) {
    const rate = CARDS.dynamodb.variable * (dynamoProvisioned ? 0.6 : 1)
    varCost += Math.max(0, dynamoLoad - freeTier) * rate
  }
  if (has('s3')) {
    // Clase de almacenamiento: cambia cuánto cuesta escribir (guardar) y leer (recuperar).
    const rates: Record<string, { write: number; read: number }> = {
      s3_it: { write: 0.6, read: 1 },
      s3_ia: { write: 0.4, read: 2.5 },
      s3_onezone: { write: 0.3, read: 2 },
      s3_glacier: { write: 0.1, read: 1 },
    }
    const rate = (s3Class ? rates[s3Class] : undefined) ?? { write: 1, read: 1 }
    let avalanche = 1
    if (cond === 'avalancha_fotos') {
      if (s3Class !== null) {
        if (day === 0) notes.push('cond_mitigada')
      } else {
        avalanche = 4
        notes.push('cond_fotos')
      }
    }
    const s3Reads = Math.max(0, served - servedWrites)
    varCost +=
      avalanche * (servedWrites * BALANCE.s3WritePerK * rate.write + s3Reads * CARDS.s3.variable * rate.read)
    // El almacenamiento de fotos pesa: la avalancha cobra además $0,05 por mil.
    if (avalanche > 1) varCost += served * 0.05
  }
  // Aurora Serverless v2 cobra por las consultas que atiende.
  if (auroraServerlessCap > 0) varCost += 0.08 * Math.min(rdsLoad, auroraServerlessCap)
  if (has('athena')) varCost += served * CARDS.athena.variable
  // Bedrock cobra por uso (tokens) cada solicitud que llega a tu origen.
  if (has('bedrock')) varCost += servedOrigin * CARDS.bedrock.variable * impact.lambdaCostMult
  if (has('ses')) varCost += served * CARDS.ses.variable
  if (has('sqs')) varCost += Math.max(0, servedWrites + queuedOut - freeTier) * CARDS.sqs.variable
  if (has('sns')) varCost += servedOrigin * CARDS.sns.variable
  if (has('eventbridge')) varCost += servedOrigin * CARDS.eventbridge.variable
  if (has('stepfunctions')) varCost += servedOrigin * CARDS.stepfunctions.variable
  varCost += impact.natPerK * originDemand
  if (t('finops')) varCost *= 0.8
  const cost = fixedCost + varCost

  // ---- Pilares (cartas y configuraciones) ----
  const pillars = new Set<Pillar>()
  for (const card of cards) {
    const pillar = CARDS[card.id].pillar
    if (pillar && (card.id !== 'waf' || wafActive)) pillars.add(pillar)
    for (const c of card.cfg ?? []) {
      const cfgPillar = CONFIGS[c].pillar
      if (cfgPillar) pillars.add(cfgPillar)
    }
  }
  const escalatedToday = ctx.escalated === true && day >= 2
  const valuePerK = contract.valuePerK * (escalatedToday ? BALANCE.slaPayMult : 1)
  const gross = served * valuePerK
  if (gross > 0 && cost <= BALANCE.costPillarMaxRatio * gross) pillars.add('costos')
  else {
    pillars.delete('costos')
    if (gross > 0) notes.push('sin_costos')
  }
  const uses: number[] = []
  if (fixedBase > 0) uses.push(computeUse)
  if (rdsCap > 0) uses.push(rdsUse)
  if (dynamoProvisioned && dynamoCap > 0) uses.push(dynamoUse)
  const idle = uses.some((use) => use < BALANCE.sustainabilityMinUse)
  if (!idle && processed > 0) pillars.add('sostenibilidad')
  else {
    pillars.delete('sostenibilidad')
    if (idle) notes.push('ocioso')
  }

  // ---- Satisfacción ----
  const combos = detectCombos(n)
  const reqs = requirementsOn(contract, day)
  const unmet = reqs.filter((req) => !isRequirementMet(req, board))
  if (cond === 'cambio_requisitos' && day === condDay && contract.extraRequirement) notes.push('cond_requisito')
  if (unmet.length > 0) notes.push('requisito')
  let pillarCount = pillars.size
  if (boss === 'auditoria' && pillars.has('seguridad')) pillarCount += 1
  let bonus = 0
  if (has('iam')) bonus += p('menor_privilegio') ? 0.5 : 0.2
  if (has('sns')) bonus += 0.1 * (n('sqs') + n('lambda'))
  if (has('eventbridge')) bonus += 0.1 * n('lambda')
  if (has('guardduty')) {
    bonus += 0.1 * cards.filter((c) => CARDS[c.id].pillar === 'seguridad').length
  }
  if (has('cloudwatch')) bonus += 0.1 * combos.length
  if (p('responsabilidad')) bonus += 0.1 * cards.filter((c) => MANAGED.includes(c.id)).length
  if (p('mvp') && cards.length <= 4) bonus += 0.8
  if (p('region_cercana')) bonus += 0.2
  if ((has('rds_proxy') || anyCfg('proxy')) && has('lambda') && has('rds')) bonus += 0.2
  if (cond === 'arranques_frio') {
    const cold = board.computo.filter((c) => c.id === 'lambda' && !hasCfg(c, 'conc_aprovisionada')).length
    if (cold > 0) {
      bonus -= 0.3 * cold
      notes.push('cond_frio')
    } else if (has('lambda') && day === 0) notes.push('cond_mitigada')
  }
  if (p('multi_region') && has('route53')) bonus += 0.3
  if (p('devops')) bonus += 0.05 * mods.devopsStacks
  if (p('monitoreo_sintetico')) bonus += 0.1 * mods.syntheticStacks
  if (mods.debtPenalty > 0) {
    bonus -= mods.debtPenalty
    notes.push('deuda_en_mano')
  }
  bonus += impact.satDelta
  // Glacier en una app: recuperar archivos tarda horas y el cliente lo nota.
  if (!isStatic && s3Class === 's3_glacier' && reads > 0) {
    bonus -= 0.3
    notes.push('s3_glacier')
  }
  if (isStatic && s3Class === 's3_glacier' && originLoad > staticCap) notes.push('s3_glacier')
  // ---- Equipo ----
  if (t('becaria')) {
    bonus += 0.1 * cards.filter((c) => CARDS[c.id].rarity === 'inicial' || CARDS[c.id].rarity === 'comun').length
  }
  if (t('microservicios')) bonus += 0.15 * cards.length
  bonus += mods.cuyStacks

  let satisfaction =
    1 + BALANCE.pillarBonus * pillarCount + BALANCE.comboBonus * combos.length + bonus
  if (p('eventos') && board.integracion.length >= 2) satisfaction *= 1.5
  if (p('revision_wa') && pillars.size >= 6) satisfaction *= 2
  if (t('ingeniero_3am')) {
    const peak =
      event === 'campana' ||
      event === 'viral' ||
      (boss === 'black_friday' && (day === 3 || day === 4)) ||
      incidentId === 'interplanetario'
    const quiet = event === 'feriado' || incidentId === 'mundial'
    if (peak) {
      satisfaction *= 2
      notes.push('equipo_pico')
    } else if (quiet) {
      satisfaction *= 0.5
      notes.push('equipo_tranquilo')
    }
  }
  const placed = allCards(ctx.board).length
  if (t('minimalista') && placed > 0 && placed <= 4) {
    satisfaction *= 2.5
    notes.push('equipo_minimalista')
  }
  if (t('no_documenta')) satisfaction *= 1.5
  if (t('consultor')) satisfaction *= 2
  if (boss === 'ceo_blog' && day >= 2 && allCards(ctx.board).length < 6) {
    satisfaction *= 0.5
    notes.push('jefe_ceo')
  }
  satisfaction = Math.max(0.1, satisfaction) * BALANCE.unmetFactor ** unmet.length

  // ---- Resultado ----
  const revenue = served * valuePerK * satisfaction
  const penaltyMult = escalatedToday ? BALANCE.slaPenaltyMult : 1
  const incidentFine = impact.fine
  const penalty = lost * BALANCE.slaPenaltyPerK * penaltyMult + incidentFine
  const profit = revenue - cost - penalty

  // Eventos de demanda: el resultado depende de cómo aguantó la arquitectura.
  let incidentOutcome: IncidentOutcome | null = impact.outcome
  if (incidentId === 'interplanetario') incidentOutcome = lost < 1 ? 'defendido' : 'golpe'
  if (incidentId === 'mundial') incidentOutcome = idle ? 'golpe' : 'defendido'
  const incident = azDown || regionDay || incidentOutcome === 'golpe'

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
    incidentId,
    incidentOutcome,
    incidentFine,
  }
}
