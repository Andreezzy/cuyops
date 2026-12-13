import type { TeamId } from '../engine/types.ts'

/** Puestos del Equipo (los comodines de la partida). */
export const TEAM_SLOTS = 5

export interface TeamDef {
  id: TeamId
  name: string
  rarity: 'comun' | 'poco_comun' | 'rara'
  /** Precio en unidades (× priceUnit × multiplicador del acto). */
  price: number
  /** Retrato propio en public/assets (si falta, se usa el del cuy). */
  art: string
  effect: string
  /** Una línea de personalidad: personajes ficticios. */
  flavor: string
}

export const TEAM: Record<TeamId, TeamDef> = {
  becaria: {
    id: 'becaria',
    name: 'Becaria entusiasta',
    rarity: 'comun',
    price: 4,
    art: 'equipo-becaria',
    effect: '+0,1 Satisfacción por cada carta común o inicial en el tablero.',
    flavor: '«¡Ya leí toda la documentación de S3!»',
  },
  finops: {
    id: 'finops',
    name: 'Experta en FinOps',
    rarity: 'comun',
    price: 4,
    art: 'equipo-finops',
    effect: '−20 % de costo variable (por uso).',
    flavor: 'Revisa la factura cada mañana con el café.',
  },
  ingeniero_3am: {
    id: 'ingeniero_3am',
    name: 'Ingeniero de las 3 a.m.',
    rarity: 'comun',
    price: 4,
    art: 'equipo-ingeniero_3am',
    effect: 'Días con pico (campaña, viral, Black Friday): Satisfacción ×2. Días tranquilos (feriado, Mundial): ×0,5.',
    flavor: 'Rinde mejor cuando todo se está incendiando.',
  },
  minimalista: {
    id: 'minimalista',
    name: 'Arquitecta minimalista',
    rarity: 'poco_comun',
    price: 6,
    art: 'equipo-minimalista',
    effect: 'Satisfacción ×2,5 si el tablero tiene 4 cartas o menos.',
    flavor: '«La mejor pieza es la que no tienes que operar.»',
  },
  microservicios: {
    id: 'microservicios',
    name: 'Fan de los microservicios',
    rarity: 'poco_comun',
    price: 6,
    art: 'equipo-microservicios',
    effect: '+0,15 Satisfacción por cada carta en el tablero, pero los costos fijos suben un 10 %.',
    flavor: 'Separó el login en 14 servicios. Funciona. Casi siempre.',
  },
  pasante_root: {
    id: 'pasante_root',
    name: 'Pasante con acceso root',
    rarity: 'poco_comun',
    price: 6,
    art: 'equipo-pasante_root',
    effect: '+2 cartas en la mano. Cada día, 10 % de probabilidad de filtración (multa) salvo que tengas IAM en el tablero.',
    flavor: 'Nadie recuerda quién le dio esos permisos.',
  },
  paranoica: {
    id: 'paranoica',
    name: 'Paranoica de seguridad',
    rarity: 'poco_comun',
    price: 6,
    art: 'equipo-paranoica',
    effect: 'Los eventos de seguridad que te golpean cuestan la mitad (multa y Satisfacción).',
    flavor: 'Tiene MFA hasta en la cafetera.',
  },
  no_documenta: {
    id: 'no_documenta',
    name: 'El que no documenta',
    rarity: 'rara',
    price: 8,
    art: 'equipo-no_documenta',
    effect: 'Satisfacción ×1,5. Si lo despides, se lleva el conocimiento: pierdes 2 cartas al azar del mazo.',
    flavor: 'Todo está en su cabeza. Literalmente todo.',
  },
  cuy_produccion: {
    id: 'cuy_produccion',
    name: 'Cuy de producción',
    rarity: 'rara',
    price: 8,
    art: 'equipo-cuy_produccion',
    effect: '+0,2 Satisfacción permanente por cada evento sorpresa que defiendes mientras está en el equipo.',
    flavor: 'Sobrevivió a tres migraciones y a un DROP TABLE.',
  },
  consultor: {
    id: 'consultor',
    name: 'Consultor carísimo',
    rarity: 'rara',
    price: 8,
    art: 'equipo-consultor',
    effect: 'Satisfacción ×2, pero cobra su tarifa al cerrar cada contrato.',
    flavor: 'Trae diapositivas muy bonitas.',
  },
}

export const TEAM_IDS = Object.keys(TEAM) as TeamId[]

/** Tarifa del Consultor carísimo por contrato, en unidades de precio. */
export const CONSULTANT_FEE = 3
