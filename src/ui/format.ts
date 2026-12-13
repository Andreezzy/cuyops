import { CARDS } from '../content/cards.ts'
import type { CardId, Layer, Pillar } from '../engine/types.ts'

const money = new Intl.NumberFormat('es', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtMoney = (n: number) => `${n < 0 ? '−' : ''}$${money.format(Math.abs(Math.round(n)))}`
export const fmtK = (n: number) => (Number.isFinite(n) ? `${money.format(Math.round(n))}k` : '∞')
export const fmtMult = (n: number) => `×${decimal.format(n)}`
export const fmtRate = (n: number) => decimal.format(n)

export const LAYER_INFO: Record<Layer, { name: string; icon: string }> = {
  borde: { name: 'Borde', icon: '🌐' },
  computo: { name: 'Cómputo', icon: '⚙️' },
  datos: { name: 'Datos', icon: '🗄️' },
  integracion: { name: 'Integración', icon: '🔀' },
  seguridad: { name: 'Seguridad y operación', icon: '🛡️' },
}

export const PILLAR_INFO: Record<Pillar, { name: string; icon: string }> = {
  excelencia: { name: 'Excelencia operativa', icon: '🛠️' },
  seguridad: { name: 'Seguridad', icon: '🔒' },
  fiabilidad: { name: 'Fiabilidad', icon: '🛟' },
  rendimiento: { name: 'Eficiencia del rendimiento', icon: '⚡' },
  costos: { name: 'Optimización de costos', icon: '💰' },
  sostenibilidad: { name: 'Sostenibilidad', icon: '🌱' },
}

export function costLabel(id: CardId): string {
  const def = CARDS[id]
  const parts: string[] = []
  if (def.fixed > 0) parts.push(`$${def.fixed}/día`)
  if (def.variable > 0) parts.push(`$${fmtRate(def.variable)}/mil`)
  return parts.length > 0 ? parts.join(' + ') : 'Sin costo'
}
