// Resolución de los eventos sorpresa contra la arquitectura del día. Función pura y determinista.
import { EC2_IDS } from '../content/cards.ts'
import { BALANCE } from '../content/world.ts'
import { pick, rngFor } from './rng.ts'
import {
  LAYERS,
  type Board,
  type CardId,
  type CardInstance,
  type ConfigId,
  type IncidentId,
  type IncidentOutcome,
  type PracticeId,
} from './types.ts'

export interface IncidentImpact {
  outcome: IncidentOutcome | null
  /** Cartas que no funcionan ese día (phishing, Spot recuperada, ransomware en S3…). */
  removeUids: Set<string>
  azDown: boolean
  computeZero: boolean
  /** Factor de capacidad de cada base de datos (1 = normal, 0 = caída). */
  dbFactor: { rds: number; dynamodb: number; aurora: number }
  queueBlocked: boolean
  lambdaCostMult: number
  computeCostMult: number
  /** Costo extra por cada mil solicitudes que llegan a tu origen (NAT Gateway). */
  natPerK: number
  extraBots: number
  demandMult: number
  fine: number
  satDelta: number
}

export interface IncidentContext {
  act: number
  seed: string
  contractIndex: number
  day: number
  practices: readonly PracticeId[]
}

const noImpact = (): IncidentImpact => ({
  outcome: null,
  removeUids: new Set(),
  azDown: false,
  computeZero: false,
  dbFactor: { rds: 1, dynamodb: 1, aurora: 1 },
  queueBlocked: false,
  lambdaCostMult: 1,
  computeCostMult: 1,
  natPerK: 0,
  extraBots: 0,
  demandMult: 1,
  fine: 0,
  satDelta: 0,
})

const allOf = (board: Board): CardInstance[] => LAYERS.flatMap((layer) => board[layer])
const hasCfg = (card: CardInstance, cfg: ConfigId) => card.cfg?.includes(cfg) ?? false

/** Cartas zonales: viven en una sola AZ salvo que tengan Multi-AZ. */
export function isZonal(card: CardInstance, board: Board): boolean {
  if (EC2_IDS.includes(card.id) || card.id === 'rds' || card.id === 'elasticache') return true
  if (card.id === 's3' && card.cfg?.includes('s3_onezone')) return true
  return (card.id === 'fargate' || card.id === 'eks') && board.borde.every((c) => c.id !== 'alb')
}

export function resolveIncident(id: IncidentId | null, board: Board, ctx: IncidentContext): IncidentImpact {
  const impact = noImpact()
  if (!id) return impact
  const cards = allOf(board)
  const has = (cardId: CardId) => cards.some((c) => c.id === cardId)
  const of = (ids: readonly CardId[]) => cards.filter((c) => ids.includes(c.id))
  const anyCfg = (ids: readonly CardId[], cfg: ConfigId) => of(ids).some((c) => hasCfg(c, cfg))
  const fine = BALANCE.incidentFine * ctx.act
  const ec2 = of(EC2_IDS)
  const compute = board.computo
  const dbs = (['rds', 'dynamodb', 'aurora'] as const).filter((db) => has(db))
  const wafActive =
    (has('waf') && (has('cloudfront') || has('alb') || has('apigateway'))) || has('shield')
  const set = (outcome: IncidentOutcome) => {
    impact.outcome = outcome
    return impact
  }

  switch (id) {
    case 'drop_table': {
      if (dbs.length === 0) return set('no_aplica')
      let all = true
      for (const db of dbs) {
        const safe = has('backup') || anyCfg([db], 'pitr')
        impact.dbFactor[db] = safe ? 0.5 : 0
        if (!safe) all = false
      }
      return set(all ? 'defendido' : 'golpe')
    }
    case 'script_limpieza': {
      if (dbs.length === 0) return set('no_aplica')
      let all = true
      for (const db of dbs) {
        if (anyCfg([db], 'proteccion_borrado')) continue
        all = false
        impact.dbFactor[db] = has('backup') || anyCfg([db], 'pitr') ? 0.5 : 0
      }
      return set(all ? 'defendido' : 'golpe')
    }
    case 'ransomware': {
      if (!has('s3')) return set('no_aplica')
      if (anyCfg(['s3'], 'object_lock')) return set('defendido')
      if (has('backup') || anyCfg(['s3'], 'versionado')) {
        impact.fine = Math.round(fine * 0.3)
        return set('defendido')
      }
      for (const c of of(['s3'])) impact.removeUids.add(c.uid)
      impact.fine = fine
      return set('golpe')
    }
    case 'bucket_expuesto': {
      if (!has('s3')) return set('no_aplica')
      if (anyCfg(['s3'], 'bloqueo_publico') || anyCfg(['cloudfront'], 'oac')) return set('defendido')
      impact.fine = Math.round(fine * (has('macie') ? 0.5 : 1))
      impact.satDelta = -0.5
      return set('golpe')
    }
    case 'caida_az': {
      impact.azDown = true
      const zonal = cards.filter((c) => isZonal(c, board))
      const safe = zonal.every((c) => hasCfg(c, 'multi_az') && c.id !== 'fargate' && c.id !== 'eks' && c.id !== 's3')
      return set(safe ? 'defendido' : 'golpe')
    }
    case 'bucle_lambda': {
      if (!has('lambda')) return set('no_aplica')
      if (anyCfg(['lambda'], 'conc_reservada')) return set('defendido')
      impact.lambdaCostMult = 10
      return set('golpe')
    }
    case 'mensaje_veneno': {
      if (!has('sqs')) return set('no_aplica')
      if (anyCfg(['sqs', 'lambda'], 'dlq')) return set('defendido')
      impact.queueBlocked = true
      return set('golpe')
    }
    case 'cobro_duplicado': {
      if (!has('sqs')) return set('no_aplica')
      if (anyCfg(['sqs'], 'fifo')) return set('defendido')
      impact.fine = fine
      impact.satDelta = -0.3
      return set('golpe')
    }
    case 'despliegue_roto': {
      if (compute.length === 0) return set('no_aplica')
      if (anyCfg(['alb'], 'health_checks') || has('codedeploy') || ctx.practices.includes('iac')) {
        return set('defendido')
      }
      impact.computeZero = true
      return set('golpe')
    }
    case 'llave_github': {
      if (compute.length === 0) return set('no_aplica')
      if (anyCfg(['iam'], 'roles')) return set('defendido')
      impact.computeCostMult = has('guardduty') ? 1.5 : 3
      impact.lambdaCostMult = impact.computeCostMult
      return set('golpe')
    }
    case 'ssrf': {
      if (ec2.length === 0) return set('no_aplica')
      if (ec2.every((c) => hasCfg(c, 'imdsv2'))) return set('defendido')
      impact.fine = fine
      return set('golpe')
    }
    case 'secreto_filtrado': {
      if (!has('rds') && !has('aurora')) return set('no_aplica')
      if (has('secretsmanager')) return set('defendido')
      impact.fine = fine
      impact.satDelta = -0.3
      return set('golpe')
    }
    case 'phishing': {
      if (anyCfg(['iam'], 'mfa')) return set('defendido')
      const targets = cards.filter((c) => c.id !== 'iam')
      if (targets.length === 0) return set('no_aplica')
      const rng = rngFor(ctx.seed, 'phishing', ctx.act, ctx.contractIndex, ctx.day)
      impact.removeUids.add(pick(rng, targets).uid)
      return set('golpe')
    }
    case 'puerto_22': {
      if (ec2.length === 0) return set('no_aplica')
      if (has('ssm') || has('awsconfig')) return set('defendido')
      return set('golpe')
    }
    case 'factura_nat': {
      const servers = ec2.length > 0 || has('fargate') || has('eks')
      if (!servers || !(has('s3') || has('dynamodb'))) return set('no_aplica')
      if (has('vpc_endpoint')) return set('defendido')
      impact.natPerK = 0.15
      return set('golpe')
    }
    case 'spot_recuperado': {
      const spot = ec2.filter((c) => hasCfg(c, 'spot'))
      if (spot.length === 0) return set('no_aplica')
      const lost = spot.filter((c) => !hasCfg(c, 'auto_scaling'))
      for (const c of lost) impact.removeUids.add(c.uid)
      return set(lost.length === 0 ? 'defendido' : 'golpe')
    }
    case 'ola_bots': {
      impact.extraBots = BALANCE.botWave * ctx.act
      return set(wafActive ? 'defendido' : 'golpe')
    }
    case 'ddos': {
      impact.extraBots = BALANCE.ddosWave * ctx.act
      return set(wafActive ? 'defendido' : 'golpe')
    }
    case 'error_cache': {
      if (!has('cloudfront')) return set('no_aplica')
      if (anyCfg(['cloudfront'], 'invalidacion')) return set('defendido')
      impact.satDelta = -0.3
      return set('golpe')
    }
    case 'aws_cierra_ec2': {
      if (ec2.length === 0) return set('no_aplica')
      for (const c of ec2) impact.removeUids.add(c.uid)
      return set(compute.some((c) => !EC2_IDS.includes(c.id)) ? 'defendido' : 'golpe')
    }
    case 'sandbox_ses': {
      if (!has('ses')) return set('no_aplica')
      if (anyCfg(['ses'], 'acceso_produccion')) return set('defendido')
      for (const c of of(['ses'])) impact.removeUids.add(c.uid)
      return set('golpe')
    }
    case 'cuota_tokens': {
      if (!has('bedrock')) return set('no_aplica')
      if (anyCfg(['bedrock'], 'throughput')) return set('defendido')
      for (const c of of(['bedrock'])) impact.removeUids.add(c.uid)
      return set('golpe')
    }
    case 'interplanetario': {
      impact.demandMult = 4
      return impact // el resultado depende de si la arquitectura aguanta (lo decide la simulación)
    }
    case 'mundial': {
      impact.demandMult = 0.3
      return impact
    }
  }
}
