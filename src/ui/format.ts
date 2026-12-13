import { CARDS } from '../content/cards.ts'
import { configCost } from '../content/configs.ts'
import type { CardId, ConfigId, Layer, Pillar } from '../engine/types.ts'

const money = new Intl.NumberFormat('es', { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const fmtMoney = (n: number) => `${n < 0 ? '−' : ''}$${money.format(Math.abs(Math.round(n)))}`
export const fmtK = (n: number) => (Number.isFinite(n) ? `${money.format(Math.round(n))}k` : '∞')
export const fmtMult = (n: number) => `×${decimal.format(n)}`
export const fmtRate = (n: number) => decimal.format(n)

export const LAYER_INFO: Record<Layer, { name: string; short: string; art: string }> = {
  borde: { name: 'Entrada', short: 'Entrada', art: 'carta-borde' },
  computo: { name: 'Cómputo', short: 'Cómputo', art: 'carta-computo' },
  datos: { name: 'Datos', short: 'Datos', art: 'carta-datos' },
  integracion: { name: 'Integración', short: 'Integración', art: 'carta-integracion' },
  seguridad: { name: 'Seguridad y operación', short: 'Seg. y op.', art: 'carta-seguridad' },
}

export const PILLAR_INFO: Record<Pillar, { name: string; short: string }> = {
  excelencia: { name: 'Excelencia operativa', short: 'OPS' },
  seguridad: { name: 'Seguridad', short: 'SEG' },
  fiabilidad: { name: 'Fiabilidad', short: 'FIA' },
  rendimiento: { name: 'Eficiencia del rendimiento', short: 'REN' },
  costos: { name: 'Optimización de costos', short: 'COS' },
  sostenibilidad: { name: 'Sostenibilidad', short: 'SOS' },
}

export function costLabel(id: CardId, cfg: readonly ConfigId[] = []): string {
  const def = CARDS[id]
  const parts: string[] = []
  // Spot cobra el 30 % del precio de la instancia; las configuraciones suman su costo diario.
  const fixed = def.fixed * (cfg.includes('spot') ? 0.3 : 1) + configCost(cfg)
  if (fixed > 0) parts.push(`$${Number.isInteger(fixed) ? fixed : fmtRate(fixed)}/día`)
  if (def.variable > 0) parts.push(`$${fmtRate(def.variable)}/mil`)
  return parts.length > 0 ? parts.join(' + ') : 'Sin costo'
}
