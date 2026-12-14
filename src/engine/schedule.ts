// Calendario de sorpresas de un cliente: qué evento cae cada día. Lo usan la partida y el generador
// del modo libre (para comprobar que la arquitectura de referencia aguanta todo el plazo).
import type { LevelDef } from '../content/levels.ts'
import type { EventId } from './types.ts'

/** Problemas que siguen activos después del día en que aparecen, hasta que se corrigen. */
export const STICKY: readonly EventId[] = ['disco_lleno', 'factura_s3', 'consultas']

export interface EventPlan {
  /** Día (índice desde 0) y evento de la sorpresa principal. */
  eventDay: number
  eventId: EventId | null
  /** Día y evento de la segunda sorpresa (repaso), o -1 si no hay. */
  reviewDay: number
  reviewId: EventId | null
}

/** El evento que cae en un día: la sorpresa, la segunda sorpresa o la secuela de la primera. */
export function scheduledEvent(level: LevelDef, plan: EventPlan, day: number): EventId | null {
  if (day === plan.eventDay) return plan.eventId
  if (day === plan.reviewDay) return plan.reviewId
  const after = level.aftershock
  if (after && day > plan.eventDay && (day - plan.eventDay) % after.every === 0) return after.event
  return null
}
