import { BALANCE } from '../content/balance.ts'
import {
  EC2_SIZES,
  LANE_ART,
  OPTIONS,
  RDS_SIZES,
  S3_CLASSES,
  SERVICES,
} from '../content/services.ts'
import { ec2Cap, ec2Size, nodeCost, rdsSize } from '../engine/sim.ts'
import type { DayState, Lane, Node } from '../engine/types.ts'

const int = new Intl.NumberFormat('es', { maximumFractionDigits: 0, useGrouping: 'always' })
const dec = new Intl.NumberFormat('es', { maximumFractionDigits: 1, useGrouping: 'always' })

export const fmtInt = (n: number) => int.format(Math.round(n))
export const fmtMoney = (n: number) => `${n < 0 ? '−' : ''}$${dec.format(Math.abs(n))}`
export const fmtPct = (n: number) => `${int.format(Math.floor(n * 100))} %`

/** Carril donde se dibuja la carta: una EC2 con la base de datos instalada va en Datos. */
export function nodeLane(n: Node): Lane {
  return n.service === 'ec2' && n.opts.includes('bd') ? 'datos' : SERVICES[n.service].lane
}

export function nodeName(n: Node): string {
  switch (n.service) {
    case 'ec2':
      return `EC2 ${EC2_SIZES[ec2Size(n)].label}${n.opts.includes('bd') ? ' con base de datos' : ''}`
    case 'rds':
      return `RDS ${RDS_SIZES[rdsSize(n)].label}`
    case 's3':
      return n.size && n.size !== 'standard' && n.size in S3_CLASSES
        ? `S3 ${S3_CLASSES[n.size as keyof typeof S3_CLASSES].label}`
        : 'S3'
    default:
      return SERVICES[n.service].name
  }
}

export function nodeArt(n: Node): string {
  if (n.service === 'ec2') return EC2_SIZES[ec2Size(n)].art ?? SERVICES.ec2.art
  if (n.service === 's3' && n.size === 'glacier') return 'carta-glacier'
  return SERVICES[n.service].art
}

export const nodeFallback = (n: Node) => LANE_ART[nodeLane(n)]

/** Capacidad o función de la carta, en una línea. */
export function nodeCapText(n: Node): string {
  switch (n.service) {
    case 'ec2':
      if (n.opts.includes('bd')) return `${fmtInt(BALANCE.ec2Db[ec2Size(n)])} consultas/h`
      return n.opts.includes('asg')
        ? `1 a ${BALANCE.asgMax} × ${fmtInt(ec2Cap(n))} visitas/h`
        : `${fmtInt(ec2Cap(n))} visitas/h`
    case 'rds': {
      const cap = BALANCE.rds[rdsSize(n)].cap
      return `${fmtInt(cap)} consultas/h${n.opts.includes('replica') ? ` + ${fmtInt(cap)} lecturas` : ''}`
    }
    case 's3':
      return 'Archivos y fotos'
    case 'alb':
      return 'Reparte entre servidores'
    case 'cloudfront':
      return 'Caché de contenido fijo'
    case 'elasticache':
      return 'Caché de consultas'
    case 'backup':
      return 'Copias programadas'
    case 'kms':
      return 'Claves de cifrado'
    case 'savings':
      return `−${Math.round(BALANCE.savingsDiscount * 100)} % del cómputo comprometido`
  }
}

export function nodeCostText(n: Node): string {
  if (n.service === 'ec2' && n.opts.includes('asg'))
    return `$${nodeCost(n)}/día por servidor encendido`
  if (n.service === 'savings') return 'Sin costo propio'
  return `${fmtMoney(nodeCost(n))}/día`
}

export function nodeChips(n: Node): string[] {
  const chips = n.opts.filter((o) => o !== 'bd').map((o) => OPTIONS[o].short)
  if (n.service === 'ec2' && !n.opts.includes('asg'))
    chips.push(`Zona ${n.zone === 'b' ? 'B' : 'A'}`)
  if (n.service === 'rds')
    chips.unshift(
      n.opts.includes('multi_az') || n.opts.includes('replica') ? 'Zonas A y B' : 'Zona A',
    )
  return chips
}

/** Costo estimado del tablero por día (Auto Scaling, con un servidor encendido). */
export function boardCost(board: readonly Node[]): number {
  return board.reduce((s, n) => s + nodeCost(n), 0)
}

export const STATE_INFO: Record<DayState, { label: string; mood: 'feliz' | 'normal' | 'panico' }> =
  {
    verde: { label: 'Todo bien', mood: 'feliz' },
    amarillo: { label: 'Parcial', mood: 'normal' },
    rojo: { label: 'Mal día', mood: 'panico' },
  }
