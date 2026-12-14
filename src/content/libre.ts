// Contenido del modo libre: rubros de clientes, frases del encargo y cómo sube la dificultad.
// Los nombres son inventados. Las sorpresas de cada rubro son las que tienen sentido para su negocio.
import type { EventId } from '../engine/types.ts'
import type { LevelDef } from './levels.ts'

export interface Rubro {
  kind: string
  emoji: string
  names: string[]
  /** Qué hace el cliente con la web, en sus palabras. */
  intro: string
  /** Parte del tráfico por bloque [madrugada, día, noche]; si falta, la de BALANCE (de noche). */
  shares?: [number, number, number]
  reads: number
  cacheable: number
  staticShare: number
  uploads: boolean
  needsS3: boolean
  /** Sorpresas posibles para este rubro. */
  events: EventId[]
}

const DE_DIA: [number, number, number] = [0.06, 0.66, 0.28]

export const RUBROS: Rubro[] = [
  {
    kind: 'Restaurante',
    emoji: '🍜',
    names: [
      'Cevichería El Muelle',
      'Picantería La Tía Rosa',
      'Chifa Gran Dragón',
      'Anticuchos Doña Gloria',
    ],
    intro: 'Recibimos pedidos y reservas por la web.',
    reads: 0.85,
    cacheable: 0.5,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'campana', 'influencer', 'caida_az'],
  },
  {
    kind: 'Tienda en línea',
    emoji: '🛍️',
    names: ['Zapatería Paso Firme', 'Tienda de Ropa Killa', 'Electro Andes', 'Juguetería La Ronda'],
    intro: 'Vendemos por la web: catálogo, carrito y pagos.',
    reads: 0.9,
    cacheable: 0.6,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'campana', 'influencer', 'caida_az', 'consultas'],
  },
  {
    kind: 'Fotografía',
    emoji: '📸',
    names: ['Estudio Foto Wari', 'Imprenta Color Vivo', 'Estudio Enfoque'],
    intro: 'Los clientes suben sus fotos para imprimirlas o editarlas.',
    reads: 0.7,
    cacheable: 0.3,
    staticShare: 0.5,
    uploads: true,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'campana', 'disco_lleno', 'caida_az'],
  },
  {
    kind: 'Gimnasio',
    emoji: '🏋️',
    names: ['Gimnasio Titán', 'Box Cumbre', 'Club Deportivo Huáscar'],
    intro: 'Los socios reservan sus clases por la web.',
    reads: 0.8,
    cacheable: 0.1,
    staticShare: 0.1,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'influencer', 'caida_az'],
  },
  {
    kind: 'Cine',
    emoji: '🎬',
    names: ['Cine Estrella', 'Cinema Los Andes', 'Multicine Rímac'],
    intro: 'Vendemos las entradas por la web.',
    shares: [0.02, 0.18, 0.8],
    reads: 0.8,
    cacheable: 0.4,
    staticShare: 0.2,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'estreno', 'campana', 'caida_az'],
  },
  {
    kind: 'Clínica',
    emoji: '🩺',
    names: ['Clínica San Martín', 'Policlínico Vida', 'Centro Médico Aurora'],
    intro: 'Los pacientes sacan citas y ven sus resultados en línea.',
    shares: DE_DIA,
    reads: 0.5,
    cacheable: 0.2,
    staticShare: 0.2,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'caida_az'],
  },
  {
    kind: 'Notaría',
    emoji: '📜',
    names: ['Notaría Quispe', 'Notaría Salazar', 'Estudio Legal Mendoza'],
    intro: 'Guardamos los contratos que suben los clientes y los empleados.',
    shares: DE_DIA,
    reads: 0.6,
    cacheable: 0.3,
    staticShare: 0.2,
    uploads: true,
    needsS3: true,
    events: ['falla_instancia', 'caida_az', 'sobrescritura', 'borrado', 'factura_s3'],
  },
  {
    kind: 'Archivo',
    emoji: '🗄️',
    names: ['Archivo Regional del Sur', 'Biblioteca Municipal Central', 'Archivo Histórico Andino'],
    intro: 'Digitalizamos documentos para que se puedan consultar en línea.',
    shares: DE_DIA,
    reads: 0.7,
    cacheable: 0.3,
    staticShare: 0.3,
    uploads: true,
    needsS3: true,
    events: ['falla_instancia', 'caida_az', 'borrado', 'factura_s3'],
  },
  {
    kind: 'Colegio',
    emoji: '🏫',
    names: ['Colegio San Andrés', 'Instituto Horizonte', 'Academia Pre Cumbre'],
    intro: 'Los alumnos ven sus notas y suben sus tareas.',
    shares: DE_DIA,
    reads: 0.75,
    cacheable: 0.4,
    staticShare: 0.3,
    uploads: true,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'disco_lleno', 'caida_az'],
  },
  {
    kind: 'Delivery',
    emoji: '🛵',
    names: ['Pizzería Volcán', 'Delivery Al Toque', 'Hamburguesas El Puente'],
    intro: 'Recibimos pedidos a domicilio por la web.',
    reads: 0.7,
    cacheable: 0.4,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    events: ['disco_bd', 'falla_instancia', 'campana', 'influencer', 'caida_az'],
  },
]

/** Frase del encargo que insinúa cada sorpresa, en palabras del cliente y sin nombrar servicios. */
export const EVENT_HINTS: Partial<Record<EventId, string>> = {
  disco_bd: 'Todo lo importante vive en la base de datos: no podemos perderlo.',
  falla_instancia: 'La web no se puede caer justo cuando más gente entra.',
  campana: 'Movemos mucho las redes sociales y a veces algo se vuelve viral.',
  influencer: 'Movemos mucho las redes sociales y a veces algo se vuelve viral.',
  estreno: 'A veces agregamos funciones a último minuto.',
  caida_az: 'La web tiene que seguir en pie aunque falle algo grande en el centro de datos.',
  disco_lleno: 'Cada mes se suben más archivos que el anterior.',
  sobrescritura: 'Varias personas suben y reemplazan documentos todos los días.',
  borrado: 'Varias personas suben y reemplazan documentos todos los días.',
  factura_s3: 'Guardamos documentos de muchos años, y casi nadie vuelve a leer los antiguos.',
  consultas: 'Estamos por estrenar filtros nuevos en el catálogo.',
}

/** Sorpresas que se parecen: un cliente no trae dos del mismo grupo. */
export const EVENT_GROUP: Partial<Record<EventId, string>> = {
  campana: 'pico',
  influencer: 'pico',
  estreno: 'pico',
  sobrescritura: 'archivos',
  borrado: 'archivos',
}

/** Secuela de cada sorpresa (desde cierta dificultad): vuelve cada dos días. */
export const AFTERSHOCKS: Partial<Record<EventId, NonNullable<LevelDef['aftershock']>>> = {
  falla_instancia: {
    event: 'falla_repetida',
    every: 2,
    warning: 'Desde la falla, otro servidor puede caer cualquier noche.',
  },
  caida_az: {
    event: 'caida_az_repetida',
    every: 2,
    warning: 'Desde la caída, una zona puede volver a quedar fuera de servicio cualquier día.',
  },
  sobrescritura: {
    event: 'archivo_repetido',
    every: 2,
    warning: 'Desde el error, alguien puede volver a perder un documento cualquier día.',
  },
  borrado: {
    event: 'archivo_repetido',
    every: 2,
    warning: 'Desde el error, alguien puede volver a perder un documento cualquier día.',
  },
}

/** Eventos anunciados en el pronóstico (no son sorpresa): de noche llega más gente. */
export const KNOWN_EVENTS = ['Feriado largo', 'Fin de mes', 'Día de ofertas', 'Fecha de pago']

export interface Tier {
  /** Desde qué número de cliente rige. */
  from: number
  /** Cómo lo ve el jugador en el encargo: sube sin anticipar cuál es la sorpresa. */
  risk: 'Bajo' | 'Medio' | 'Alto' | 'Extremo'
  /** El presupuesto es el costo de la arquitectura de referencia por este margen. */
  margin: number
  /** Sorpresas posibles en este tramo (se cruzan con las del rubro). */
  events: EventId[]
  /** Probabilidad de una segunda sorpresa. */
  second: number
  /** Las sorpresas que tienen secuela la traen. */
  aftershock: boolean
}

const BASICAS: EventId[] = ['disco_bd', 'falla_instancia', 'campana', 'influencer', 'estreno']
const MEDIAS: EventId[] = [...BASICAS, 'caida_az', 'disco_lleno', 'sobrescritura', 'borrado']
const TODAS: EventId[] = [...MEDIAS, 'factura_s3', 'consultas']

export const TIERS: Tier[] = [
  { from: 1, risk: 'Bajo', margin: 1.4, events: BASICAS, second: 0, aftershock: false },
  { from: 4, risk: 'Medio', margin: 1.25, events: MEDIAS, second: 0, aftershock: true },
  { from: 7, risk: 'Alto', margin: 1.15, events: TODAS, second: 0.5, aftershock: true },
  { from: 11, risk: 'Extremo', margin: 1.05, events: TODAS, second: 1, aftershock: true },
]

/** Puntaje del modo libre por cada cliente completado. */
export const FREE_SCORE = { perStar: 100, perDollarSaved: 5 }

/**
 * Visitas por hora en la hora más cargada del primer cliente, y cuánto crecen de un cliente al
 * siguiente. Se mide el pico (no las visitas del día) para que todos los rubros empiecen parejo:
 * el primer cliente se atiende con una t3.small (800 por hora) en un día normal.
 */
export const FREE_TRAFFIC = { peak: 500, growth: 1.15 }

/**
 * Desde este cliente, el margen del presupuesto baja `step` por cliente hasta `floor`. Con un margen
 * menor que 1, ni la mejor arquitectura entra en el presupuesto: así toda partida termina.
 */
export const MARGIN_DECAY = { from: 12, step: 0.08, floor: 0.4 }
