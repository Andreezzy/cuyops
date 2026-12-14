// Simulación de un día de un cliente. Pura y determinista: recibe el tablero y el evento del día.
import { BALANCE } from '../content/balance.ts'
import { EVENTS } from '../content/events.ts'
import { RDS_SIZES } from '../content/services.ts'
import type { LevelDef } from '../content/levels.ts'
import type {
  BlockResult,
  CostLine,
  DayResult,
  DayState,
  Ec2Size,
  EventId,
  EventOutcome,
  Node,
  NoteCode,
  RdsSize,
  ServiceId,
  Zone,
} from './types.ts'

export interface DayInput {
  level: LevelDef
  board: readonly Node[]
  /** Índice del día (desde 0). */
  day: number
  /** Evento sorpresa de hoy, si hay. */
  event: EventId | null
  /** Problemas que siguen activos de días anteriores. */
  sticky: readonly EventId[]
  /** Cartas dañadas que siguen fuera de servicio (la EC2 de la base tras perder su disco). */
  broken: readonly string[]
}

/**
 * La zona que cae en «Se cayó una zona»: la que más arriesga tu arquitectura (cualquier zona puede
 * fallar, así que el juego prueba la peor). En empate, la A.
 */
export function worstZone(board: readonly Node[]): Zone {
  const weight = { a: 0, b: 0 }
  for (const n of board) {
    if (n.service === 'ec2' && !n.opts.includes('asg'))
      weight[n.zone ?? 'a'] += n.opts.includes('bd') ? 3 : 1
    if (n.service === 'rds' && !n.opts.includes('multi_az')) weight.a += 3
    if (n.service === 's3' && n.size === 'onezone') weight.a += 1
  }
  return weight.b > weight.a ? 'b' : 'a'
}

const EPS = 1e-6

export function ec2Cap(node: Node): number {
  return BALANCE.ec2[ec2Size(node)].cap
}
export function ec2Cost(node: Node): number {
  return BALANCE.ec2[ec2Size(node)].cost
}
export function ec2Size(node: Node): Ec2Size {
  return node.size === 'large' || node.size === 'xlarge' ? node.size : 'small'
}
export function rdsSize(node: Node): RdsSize {
  return node.size === 'large' ? 'large' : 'small'
}

/** Costo por día de una carta (sin Auto Scaling, que depende del uso). */
export function nodeCost(node: Node): number {
  switch (node.service) {
    case 'ec2':
      return ec2Cost(node)
    case 'rds': {
      const base = BALANCE.rds[rdsSize(node)].cost
      return (
        base * (node.opts.includes('multi_az') ? 2 : 1) + (node.opts.includes('replica') ? base : 0)
      )
    }
    case 's3':
      return BALANCE.cost.s3 + (node.opts.includes('versionado') ? BALANCE.cost.versionado : 0)
    case 'alb':
      return BALANCE.cost.alb
    case 'cloudfront':
      return BALANCE.cost.cloudfront
    case 'elasticache':
      return BALANCE.cost.elasticache
    case 'backup':
      return BALANCE.cost.backup
    case 'kms':
      return BALANCE.cost.kms
    case 'savings':
      return 0
  }
}

/** Parte del tráfico de cada bloque del día. */
export function levelBlocks(level: LevelDef) {
  return BALANCE.blocks.map((b, i) => ({ ...b, share: level.shares?.[i] ?? b.share }))
}

/** Visitas por hora en el pico normal (de noche) de un día. */
export function peakPerHour(level: LevelDef, day: number): number {
  const blocks = levelBlocks(level)
  const visits = (level.visits[day] ?? level.visits[level.visits.length - 1] ?? 0) * 1000
  return Math.max(...blocks.map((b) => (visits * b.share) / b.hours))
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function simulateDay(input: DayInput): Omit<DayResult, 'delta' | 'progress'> {
  const { level, board, day, event, sticky, broken } = input
  const ev = event ? EVENTS[event] : null
  const notes = new Set<NoteCode>()
  const has = (s: ServiceId) => board.some((n) => n.service === s)
  const find = (s: ServiceId) => board.find((n) => n.service === s)

  const visits = (level.visits[day] ?? 0) * 1000
  const known = level.known?.find((k) => k.day === day)
  const ec2s = board.filter((n) => n.service === 'ec2')
  const rds = find('rds')
  // Una EC2 con la base de datos instalada no atiende la web: hace de base si no hay RDS.
  const webs = ec2s.filter((n) => !n.opts.includes('bd'))
  const dbEc2s = ec2s.filter((n) => n.opts.includes('bd'))
  const dbEc2 = rds ? undefined : dbEc2s[0]
  if (rds && dbEc2s.length > 0) notes.add('bd_sobrante')
  const s3 = find('s3')
  const alb = has('alb')
  const zoneDown: Zone | null =
    event === 'caida_az' || event === 'caida_az_repetida' ? worstZone(board) : null

  // Con ALB, cada grupo de Auto Scaling escala solo; sin ALB, todo se comporta como un servidor fijo.
  const asgNodes = alb ? webs.filter((n) => n.opts.includes('asg')) : []
  const fixed = webs.filter((n) => !asgNodes.includes(n))
  // El servidor que falla de noche: el fijo de más capacidad.
  const serverFails = event === 'falla_instancia' || event === 'falla_repetida'
  const failedUid = serverFails
    ? ([...fixed].sort((a, b) => ec2Cap(b) - ec2Cap(a))[0]?.uid ?? null)
    : null
  if (serverFails && !failedUid && asgNodes.length > 0) notes.add('asg_reemplazo')
  const ec2Up = (n: Node, block: string) =>
    !(zoneDown && (n.zone ?? 'a') === zoneDown) && !(failedUid === n.uid && block === 'noche')

  if (webs.length === 0) notes.add('falta_ec2')
  if (!rds && !dbEc2) notes.add('falta_rds')
  if (!alb && webs.length > 1) notes.add('sin_alb')

  const cf = has('cloudfront') ? level.staticShare : 0
  // «Filtros nuevos» queda para siempre: cada visita hace más consultas desde ese día.
  const queryMult =
    event === 'consultas' || sticky.includes('consultas') ? (EVENTS.consultas.queryMult ?? 1) : 1
  const hit = has('elasticache') ? BALANCE.cacheHit * level.cacheable : 0
  const writesPerVisit = (1 - level.reads) * queryMult
  const readsPerVisit = level.reads * queryMult
  // La base principal: RDS o, si no hay, la EC2 con la base instalada (se pierde si falla su disco).
  const dbBroken = !!dbEc2 && broken.includes(dbEc2.uid)
  const diskLost = (event === 'disco_bd' && !!dbEc2 && !has('backup')) || dbBroken
  if (diskLost) notes.add('bd_danada')
  const restored = event === 'disco_bd' && !!dbEc2 && has('backup')
  const rdsCap = rds
    ? BALANCE.rds[rdsSize(rds)].cap
    : dbEc2 && !diskLost
      ? BALANCE.ec2Db[ec2Size(dbEc2)]
      : 0
  const primaryUp = rds
    ? zoneDown !== 'a' || rds.opts.includes('multi_az')
    : !!dbEc2 && !diskLost && !(zoneDown && (dbEc2.zone ?? 'a') === zoneDown)
  const hasDb = !!rds || !!dbEc2
  const replicaCap = rds?.opts.includes('replica') && zoneDown !== 'b' ? rdsCap : 0
  if (rds && zoneDown === 'a' && rds.opts.includes('multi_az')) notes.add('multi_az_ok')

  // Problemas de almacenamiento que reducen lo atendido.
  const diskFull = (event === 'disco_lleno' || sticky.includes('disco_lleno')) && !s3
  const glacierPhotos = level.uploads && s3?.size === 'glacier'
  const missingS3 = level.needsS3 && !s3
  const oneZoneDown =
    !!s3 && s3.size === 'onezone' && zoneDown === 'a' && (level.uploads || level.needsS3)
  if (diskFull) notes.add('disco_lleno')
  if (glacierPhotos) notes.add('glacier_fotos')
  if (missingS3) notes.add('falta_s3')
  if (oneZoneDown) notes.add('onezone_caida')

  const blocks: BlockResult[] = []
  const asgHours = new Map<string, number>()
  /** Gasto por hora de Auto Scaling en cada bloque (para Savings Plans). */
  const asgHourly: number[] = []
  let maxDbUseNoCache = 0
  let maxDbUse = 0
  let fixedComputeCapHours = 0
  let computeServedHours = 0
  for (const b of levelBlocks(level)) {
    const mult = b.id === 'noche' ? (ev?.nightMult ?? 1) * (known?.nightMult ?? 1) : 1
    const demand = (visits * b.share * mult) / b.hours
    const computeDemand = demand * (1 - cf)

    // Cómputo
    let computeCap = 0
    let asgInstances = 0
    let asgRate = 0
    if (alb) {
      computeCap = fixed.filter((n) => ec2Up(n, b.id)).reduce((sum, n) => sum + ec2Cap(n), 0)
      fixedComputeCapHours += fixed.reduce((sum, n) => sum + ec2Cap(n), 0) * b.hours
      for (const n of asgNodes) {
        const missing = Math.max(0, computeDemand - computeCap)
        const count = Math.min(BALANCE.asgMax, Math.max(1, Math.ceil(missing / ec2Cap(n) - EPS)))
        computeCap += count * ec2Cap(n)
        asgInstances += count
        asgRate += (count * ec2Cost(n)) / 24
        asgHours.set(n.uid, (asgHours.get(n.uid) ?? 0) + count * b.hours)
      }
    } else {
      const main = webs[0]
      computeCap = main && ec2Up(main, b.id) ? ec2Cap(main) : 0
      fixedComputeCapHours += webs.reduce((sum, n) => sum + ec2Cap(n), 0) * b.hours
    }

    asgHourly.push(asgRate)

    // Base de datos: las escrituras van a la principal; las lecturas, a la principal y a la réplica.
    const readsToDb = readsPerVisit * (1 - hit)
    let dbCap = 0
    if (hasDb && primaryUp) {
      const writeLimit = writesPerVisit > 0 ? rdsCap / writesPerVisit : Infinity
      dbCap = Math.min(writeLimit, (rdsCap + replicaCap) / (writesPerVisit + readsToDb))
    } else if (rds && replicaCap > 0) {
      dbCap = Math.min(demand * level.reads, replicaCap / Math.max(readsToDb, EPS))
      notes.add('replica_no_failover')
    }
    const computeVisitCap = cf < 1 ? computeCap / (1 - cf) : Infinity
    // A la base solo llega lo que los servidores alcanzan a procesar.
    const reaching = Math.min(demand, computeVisitCap)
    const dbLoad = reaching * (writesPerVisit + readsToDb)
    const dbCapacityOps = (primaryUp ? rdsCap : 0) + replicaCap
    if (hasDb && rdsCap + replicaCap > 0)
      maxDbUseNoCache = Math.max(
        maxDbUseNoCache,
        (reaching * (writesPerVisit + readsPerVisit)) / (rdsCap + replicaCap),
      )
    if (dbCapacityOps > 0 && dbLoad / dbCapacityOps > maxDbUse) maxDbUse = dbLoad / dbCapacityOps

    const capacityServed = Math.min(demand, computeVisitCap, dbCap)
    let served = capacityServed
    if (diskFull && b.id !== 'madrugada') served *= BALANCE.diskFullServed
    if (glacierPhotos) served *= BALANCE.glacierPhotosServed
    if (missingS3) served *= 0.5
    if (restored) served *= BALANCE.backupRestoreServed
    if (oneZoneDown) served *= 0.5
    computeServedHours += Math.min(computeDemand, computeCap) * b.hours

    const failing =
      diskLost ||
      (zoneDown !== null && (ec2s.some((n) => !ec2Up(n, b.id)) || (hasDb && !primaryUp))) ||
      (failedUid !== null && b.id === 'noche')
    let bottleneck: BlockResult['bottleneck'] = null
    if (served < demand * BALANCE.served.verde) {
      if (capacityServed >= demand * BALANCE.served.verde) bottleneck = 'archivos'
      else if (failing) bottleneck = 'falla'
      else if (computeVisitCap <= dbCap) bottleneck = 'computo'
      else bottleneck = 'bd'
    }
    blocks.push({
      id: b.id,
      hours: b.hours,
      demand,
      served,
      bottleneck,
      computeUse: computeCap > 0 ? computeDemand / computeCap : computeDemand > 0 ? 9.99 : 0,
      dbUse:
        dbCapacityOps > 0 ? dbLoad / dbCapacityOps : dbLoad > 0 || (hasDb && demand > 0) ? 9.99 : 0,
      asgInstances,
    })
  }

  for (const b of blocks) {
    if (b.bottleneck === 'computo' && webs.length > 0) notes.add('cuello_computo')
    if (b.bottleneck === 'bd' && hasDb) notes.add('cuello_bd')
    if (b.bottleneck === 'falla' && zoneDown) notes.add('zona_caida')
  }
  if (asgNodes.length > 0) {
    const counts = blocks.map((b) => b.asgInstances)
    if (Math.max(...counts) > Math.min(...counts)) notes.add('asg_escalo')
  }

  const demandTotal = blocks.reduce((s, b) => s + b.demand * b.hours, 0)
  const served = blocks.reduce((s, b) => s + b.served * b.hours, 0)
  const servedPct = demandTotal > 0 ? served / demandTotal : 1

  // Costos
  const costLines: CostLine[] = []
  const fixedEc2Cost = [...fixed, ...dbEc2s].reduce((s, n) => s + ec2Cost(n), 0)
  const asgCost = asgNodes.reduce((s, n) => s + (ec2Cost(n) * (asgHours.get(n.uid) ?? 0)) / 24, 0)
  let computeCost = fixedEc2Cost + asgCost
  if (computeCost > 0)
    costLines.push({
      label: ec2Label(
        ec2s.length,
        fixed.length + dbEc2s.length,
        asgNodes.length > 0,
        Math.max(...blocks.map((b) => b.asgInstances)),
      ),
      amount: round1(computeCost),
    })
  if (has('savings') && computeCost > 0) {
    // El compromiso cubre el gasto mínimo por hora; el descuento se aplica solo a esa parte.
    const committed = (fixedEc2Cost / 24 + Math.min(...asgHourly)) * 24
    const discount = committed * BALANCE.savingsDiscount
    computeCost -= discount
    costLines.push({ label: 'Savings Plans', amount: -round1(discount) })
    if (asgNodes.length > 0) notes.add('savings_variable')
  }
  for (const n of board) {
    if (n.service === 'ec2' || n.service === 'savings') continue
    const amount = nodeCost(n)
    if (amount > 0) costLines.push({ label: labelFor(n), amount })
  }
  if (s3 && (event === 'factura_s3' || sticky.includes('factura_s3'))) {
    const extra = s3.opts.includes('ciclo_vida')
      ? BALANCE.s3Bill.ciclo_vida
      : s3.size === 'glacier'
        ? BALANCE.s3Bill.ciclo_vida
        : s3.size === 'onezone'
          ? BALANCE.s3Bill.onezone
          : BALANCE.s3Bill.standard
    costLines.push({ label: 'Almacenamiento acumulado en S3', amount: extra })
    if (s3.opts.includes('ciclo_vida')) notes.add('ciclo_vida_ok')
  }
  const cost = round1(costLines.reduce((s, l) => s + l.amount, 0))
  const overBudget = cost > level.budget + EPS
  const wayOverBudget = cost > level.budget * BALANCE.overBudgetRed + EPS
  if (wayOverBudget) notes.add('muy_sobre_presupuesto')
  else if (overBudget) notes.add('sobre_presupuesto')
  if (
    overBudget &&
    asgNodes.length === 0 &&
    fixedComputeCapHours > 0 &&
    computeServedHours / fixedComputeCapHours < 0.4
  ) {
    notes.add('ocioso')
  }

  // Avisos sobre cartas que no aportaron.
  if (has('cloudfront') && level.staticShare < 0.15) notes.add('cf_poco')
  if (has('elasticache') && hasDb) {
    if (maxDbUseNoCache > 1 && maxDbUse <= 1) notes.add('cache_salvo')
    else if (maxDbUseNoCache <= 1) notes.add('cache_sin_uso')
  }
  if (has('kms')) notes.add('kms_sin_efecto')
  if (has('backup') && zoneDown && servedPct < BALANCE.served.verde) notes.add('backup_no_disp')

  // Resultado del evento.
  let outcome: EventOutcome | null = null
  let dataHit = false
  if (event) {
    switch (event) {
      case 'disco_bd':
        if (rds) {
          outcome = 'defendido'
          notes.add('rds_restauro')
        } else {
          outcome = 'golpe'
          dataHit = !has('backup')
          if (has('backup')) notes.add('backup_restauro')
        }
        break
      case 'disco_lleno':
        outcome = s3 ? 'defendido' : 'golpe'
        break
      case 'sobrescritura':
      case 'borrado':
      case 'archivo_repetido':
        outcome = s3?.opts.includes('versionado') ? 'defendido' : 'golpe'
        dataHit = outcome === 'golpe'
        if (outcome === 'defendido') notes.add('versionado_ok')
        else if (has('backup')) notes.add('backup_sin_versiones')
        break
      case 'factura_s3':
        outcome = s3?.opts.includes('ciclo_vida') || s3?.size === 'glacier' ? 'defendido' : 'golpe'
        break
      default:
        outcome = servedPct >= BALANCE.served.verde ? 'defendido' : 'golpe'
    }
    if (serverFails && outcome === 'defendido' && alb && failedUid) notes.add('alb_salvo')
  }

  const invalid = webs.length === 0 || !hasDb
  let state: DayState = 'verde'
  if (dataHit) notes.add('datos_perdidos')
  if (invalid || dataHit || wayOverBudget || servedPct < BALANCE.served.amarillo) state = 'rojo'
  else if (servedPct < BALANCE.served.verde || overBudget) state = 'amarillo'

  return {
    day,
    visits: demandTotal,
    served,
    lost: demandTotal - served,
    servedPct,
    blocks,
    cost,
    costLines,
    budget: level.budget,
    event:
      event && outcome ? { id: event, outcome, ...(zoneDown ? { zone: zoneDown } : {}) } : null,
    state,
    notes: [...notes],
  }
}

const servers = (k: number) => `${k} servidor${k === 1 ? '' : 'es'}`

/** Renglón de EC2 en la factura: cuántos servidores, y si Auto Scaling encendió más. */
function ec2Label(total: number, fixedCount: number, asg: boolean, asgMax: number): string {
  if (!asg) return `EC2: ${servers(total)}`
  const scaled = `Auto Scaling, hasta ${asgMax} encendido${asgMax === 1 ? '' : 's'}`
  return fixedCount > 0
    ? `EC2: ${servers(fixedCount)} fijo${fixedCount === 1 ? '' : 's'} + ${scaled}`
    : `EC2: ${scaled}`
}

function labelFor(n: Node): string {
  switch (n.service) {
    case 'rds': {
      const extras = [
        n.opts.includes('multi_az') ? 'Multi-AZ' : '',
        n.opts.includes('replica') ? 'réplica' : '',
      ]
        .filter(Boolean)
        .join(' + ')
      return `RDS ${RDS_SIZES[rdsSize(n)].label}${extras ? ` (${extras})` : ''}`
    }
    case 's3':
      return n.opts.includes('versionado') ? 'S3 (con versiones)' : 'S3'
    case 'alb':
      return 'ALB'
    case 'cloudfront':
      return 'CloudFront'
    case 'elasticache':
      return 'ElastiCache'
    case 'backup':
      return 'AWS Backup'
    case 'kms':
      return 'KMS'
    default:
      return n.service
  }
}
