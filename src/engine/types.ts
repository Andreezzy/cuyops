// Tipos del motor de reglas (v2: campaña de niveles). TypeScript puro: sin React ni DOM.
import type { LevelDef } from '../content/levels.ts'

/** Zona de disponibilidad dentro de la región. */
export type Zone = 'a' | 'b'

/** Servicio que se coloca en el tablero como carta. */
export type ServiceId =
  'ec2' | 'rds' | 's3' | 'alb' | 'cloudfront' | 'elasticache' | 'backup' | 'kms' | 'savings'

/** Carril del tablero. */
export type Lane = 'entrada' | 'computo' | 'datos' | 'gestion'

/** Clase de instancia de EC2. */
export type Ec2Size = 'small' | 'large' | 'xlarge'
/** Clase de instancia de RDS (db.t, db.m). */
export type RdsSize = 'small' | 'large'
/** Clase de almacenamiento de S3. */
export type S3Class = 'standard' | 'onezone' | 'glacier'

/** Opción de una carta del tablero. */
export type OptionId = 'bd' | 'asg' | 'multi_az' | 'replica' | 'versionado' | 'ciclo_vida'

/**
 * Algo que se aprende (se compra) en el mercado: un servicio, una clase o una opción.
 * El catálogo inicial es EC2 t y RDS db.t.
 */
export type TechId =
  | 'ec2'
  | 'ec2_large'
  | 'ec2_xlarge'
  | 'rds'
  | 'rds_large'
  | 's3'
  | 's3_glacier'
  | 's3_onezone'
  | 'alb'
  | 'asg'
  | 'cloudfront'
  | 'elasticache'
  | 'savings'
  | 'multi_az'
  | 'backup'
  | 'replica'
  | 'versionado'
  | 'ciclo_vida'
  | 'kms'

/** Carta colocada en el tablero. */
export interface Node {
  uid: string
  service: ServiceId
  /** Clase: EC2 (t, m, c), RDS (t, m) o S3 (standard, onezone, glacier). */
  size?: Ec2Size | RdsSize | S3Class
  /** Zona de una EC2 sin Auto Scaling. RDS vive en la zona A (su réplica o standby, en la B). */
  zone?: Zone
  opts: OptionId[]
}

/** Evento sorpresa de un nivel. */
export type EventId =
  | 'disco_bd'
  | 'campana'
  | 'disco_lleno'
  | 'falla_instancia'
  | 'falla_repetida'
  | 'influencer'
  | 'estreno'
  | 'caida_az'
  | 'caida_az_repetida'
  | 'sobrescritura'
  | 'borrado'
  | 'archivo_repetido'
  | 'factura_s3'
  | 'consultas'

export type EventOutcome = 'defendido' | 'golpe'

/** Dominio del examen AWS Cloud Practitioner (CLF-C02). */
export type ExamDomain = 'conceptos' | 'seguridad' | 'tecnologia' | 'facturacion'

/** Bloques horarios en que se simula un día. */
export type BlockId = 'madrugada' | 'dia' | 'noche'

/** Explicación breve que la simulación agrega al reporte del día. */
export type NoteCode =
  | 'falta_ec2'
  | 'falta_rds'
  | 'falta_s3'
  | 'sin_alb'
  | 'cuello_computo'
  | 'cuello_bd'
  | 'sobre_presupuesto'
  | 'asg_escalo'
  | 'ocioso'
  | 'cf_poco'
  | 'cache_sin_uso'
  | 'cache_salvo'
  | 'muy_sobre_presupuesto'
  | 'datos_perdidos'
  | 'bd_danada'
  | 'backup_sin_versiones'
  | 'backup_no_disp'
  | 'replica_no_failover'
  | 'multi_az_ok'
  | 'alb_salvo'
  | 'asg_reemplazo'
  | 'kms_sin_efecto'
  | 'savings_variable'
  | 'glacier_fotos'
  | 'disco_lleno'
  | 'zona_caida'
  | 'onezone_caida'
  | 'versionado_ok'
  | 'ciclo_vida_ok'
  | 'rds_restauro'
  | 'backup_restauro'
  | 'bd_sobrante'

export type DayState = 'verde' | 'amarillo' | 'rojo'

export interface BlockResult {
  id: BlockId
  hours: number
  /** Visitas por hora que llegaron. */
  demand: number
  /** Visitas por hora atendidas. */
  served: number
  /** Qué limitó el bloque, si se perdieron visitas. */
  bottleneck: 'computo' | 'bd' | 'falla' | 'archivos' | null
  /** Uso del cómputo y de la base de datos (1 = 100 %). */
  computeUse: number
  dbUse: number
  /** Instancias encendidas por Auto Scaling en el bloque. */
  asgInstances: number
}

export interface CostLine {
  label: string
  amount: number
}

export interface DayResult {
  day: number
  visits: number
  served: number
  lost: number
  /** Atendidas / llegadas (0–1). */
  servedPct: number
  blocks: BlockResult[]
  cost: number
  costLines: CostLine[]
  budget: number
  event: { id: EventId; outcome: EventOutcome; zone?: Zone } | null
  state: DayState
  /** Cambio del avance (+20, +5 o −10). */
  delta: number
  progress: number
  notes: NoteCode[]
}

export type LevelStatus = 'jugando' | 'ganado' | 'perdido'

/** Un intento de un nivel. */
export interface LevelPlay {
  levelId: number
  attempt: number
  board: Node[]
  days: DayResult[]
  progress: number
  status: LevelStatus
  /** Evento lección: día (índice desde 0) y cuál. */
  eventDay: number
  eventId: EventId | null
  /** Evento de repaso opcional. */
  reviewDay: number
  reviewId: EventId | null
  /** Zona que cae si el evento es «caída de zona». */
  downZone: Zone
  /** Problemas que siguen activos hasta que se corrigen (disco lleno, factura de S3, filtros nuevos). */
  sticky: EventId[]
  /** Cartas dañadas que siguen fuera de servicio hasta que se reemplazan. */
  broken: string[]
  uidCounter: number
  /** Resultado al terminar. */
  stars: number
  earned: number
  /** Cliente generado (modo libre). En la campaña el nivel se busca por `levelId`. */
  def?: LevelDef
}

/** Partida del modo libre: clientes al azar, uno tras otro, hasta que se va uno. */
export interface FreeRun {
  /** Clientes completados. */
  completed: number
  /** La partida terminó porque se fue un cliente. */
  over: boolean
  /** Puntaje acumulado: por cada cliente, sus estrellas y lo que le ahorraste. */
  score: number
  /** Cada cliente completado, para el resumen de la partida. */
  clients: FreeClientResult[]
  /**
   * Todo lo que hizo el jugador, en orden. Con la semilla alcanza para volver a jugar la partida
   * y comprobar el puntaje (lo hace una Lambda antes de guardarlo en la tabla de líderes).
   */
  actions: FreeAction[]
}

/** Una acción del jugador en el modo libre (lo mínimo para repetirla con el motor). */
export type FreeAction =
  | { t: 'buy'; tech: TechId }
  | { t: 'place'; spec: NodeSpec }
  | { t: 'update'; uid: string; spec: NodeSpec }
  | { t: 'remove'; uid: string }
  | { t: 'replace'; uid: string }
  | { t: 'day' }
  | { t: 'next' }
  /** El jugador deja la partida: termina con el puntaje que tiene. */
  | { t: 'quit' }

/** Configuración de una carta al colocarla o cambiarla. */
export interface NodeSpec {
  service: ServiceId
  size?: Node['size']
  zone?: Node['zone']
  opts: OptionId[]
}

export interface FreeClientResult {
  id: number
  client: string
  emoji: string
  stars: number
  /** Ahorro del cliente en los días verdes ($), el mismo del bono. */
  saved: number
  points: number
}

export interface CampaignState {
  seed: string
  money: number
  /** Lo aprendido: se puede colocar. */
  owned: TechId[]
  /** Lo que ya apareció en el mercado (lo aprendido incluido). */
  market: TechId[]
  /** Mejores estrellas por nivel. */
  stars: Record<number, number>
  /** Intentos por nivel (cambian la sorpresa de cada intento). */
  attempts: Record<number, number>
  /** Eventos vividos (para el resumen por dominio del examen y el historial del Libro). */
  log: { id: EventId; outcome: EventOutcome; level?: number }[]
  /** Servicios del tablero con que se completó cada nivel (la última vez). */
  used?: Record<number, ServiceId[]>
  play: LevelPlay | null
  /** Solo en el modo libre: el avance de la partida. */
  free?: FreeRun
}
