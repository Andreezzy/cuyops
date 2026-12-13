// Tipos del motor de reglas. TypeScript puro: sin React ni DOM.

export type Layer = 'borde' | 'computo' | 'datos' | 'integracion' | 'seguridad'

export const LAYERS: readonly Layer[] = ['borde', 'computo', 'datos', 'integracion', 'seguridad']

export type Pillar =
  | 'seguridad'
  | 'fiabilidad'
  | 'rendimiento'
  | 'excelencia'
  | 'costos'
  | 'sostenibilidad'

export const PILLARS: readonly Pillar[] = [
  'excelencia',
  'seguridad',
  'fiabilidad',
  'rendimiento',
  'costos',
  'sostenibilidad',
]

export type Rarity = 'inicial' | 'comun' | 'poco_comun' | 'rara' | 'legendaria'

export type CardId =
  | 'cloudfront'
  | 'route53'
  | 'apigateway'
  | 'alb'
  | 'ec2'
  | 'lambda'
  | 'fargate'
  | 's3'
  | 'dynamodb'
  | 'rds'
  | 'elasticache'
  | 'athena'
  | 'sqs'
  | 'sns'
  | 'eventbridge'
  | 'stepfunctions'
  | 'kinesis'
  | 'iam'
  | 'kms'
  | 'waf'
  | 'cognito'
  | 'guardduty'
  | 'cloudwatch'
  | 'cloudtrail'
  | 'trustedadvisor'
  | 'budgets'
  | 'ec2_t'
  | 'ec2_c'
  | 'ec2_r'
  | 'ec2_i'
  | 'ec2_g'
  | 'glacier'
  | 'macie'
  | 'codedeploy'
  | 'rds_proxy'
  | 'deuda_hotfix'
  | 'deuda_cve'
  | 'deuda_fatiga'
  | 'secretsmanager'
  | 'shield'
  | 'inspector'
  | 'awsconfig'
  | 'backup'
  | 'ssm'
  | 'vpc_endpoint'
  | 'aurora'
  | 'opensearch'
  | 'ses'
  | 'bedrock'
  | 'eks'
  | 'compute_optimizer'
  | 'securityhub'

/** Configuración de una carta concreta (backup, Multi-AZ, versionado…). Vive en la carta. */
export type ConfigId =
  | 'tipo_t'
  | 'tipo_c'
  | 'tipo_r'
  | 'tipo_i'
  | 'tipo_g'
  | 'multi_az'
  | 'auto_scaling'
  | 'spot'
  | 'imdsv2'
  | 'pitr'
  | 'replica'
  | 'cifrado'
  | 'proteccion_borrado'
  | 'proxy'
  | 'dax'
  | 'tablas_globales'
  | 'sharding'
  | 'versionado'
  | 's3_it'
  | 's3_ia'
  | 's3_onezone'
  | 's3_glacier'
  | 'rds_t'
  | 'rds_r'
  | 'ddb_aprov'
  | 'lambda_arm'
  | 'aurora_sv2'
  | 'bloqueo_publico'
  | 'object_lock'
  | 'replicacion'
  | 'conc_reservada'
  | 'conc_aprovisionada'
  | 'dlq'
  | 'fifo'
  | 'health_checks'
  | 'cache_api'
  | 'oac'
  | 'invalidacion'
  | 'mfa'
  | 'roles'
  | 'rotacion'
  | 'acceso_produccion'
  | 'throughput'

/** Evento sorpresa de un día: se revela al ocurrir (o antes, con CloudWatch o GuardDuty). */
export type IncidentId =
  | 'drop_table'
  | 'script_limpieza'
  | 'ransomware'
  | 'bucket_expuesto'
  | 'caida_az'
  | 'bucle_lambda'
  | 'mensaje_veneno'
  | 'cobro_duplicado'
  | 'despliegue_roto'
  | 'llave_github'
  | 'ssrf'
  | 'secreto_filtrado'
  | 'phishing'
  | 'puerto_22'
  | 'factura_nat'
  | 'spot_recuperado'
  | 'ola_bots'
  | 'ddos'
  | 'error_cache'
  | 'aws_cierra_ec2'
  | 'interplanetario'
  | 'mundial'
  | 'sandbox_ses'
  | 'cuota_tokens'

/** Integrante del Equipo: los comodines con poderes pasivos. */
export type TeamId =
  | 'becaria'
  | 'finops'
  | 'ingeniero_3am'
  | 'minimalista'
  | 'microservicios'
  | 'pasante_root'
  | 'paranoica'
  | 'no_documenta'
  | 'cuy_produccion'
  | 'consultor'

export type IncidentOutcome = 'defendido' | 'golpe' | 'no_aplica'

/** Dominio del examen AWS Cloud Practitioner (CLF-C02) al que pertenece un evento. */
export type ExamDomain = 'conceptos' | 'seguridad' | 'tecnologia' | 'facturacion'

export type Requirement =
  | 'archivos'
  | 'relacional'
  | 'global'
  | 'usuarios'
  | 'asincrono'
  | 'tiempo_real'
  | 'analitica'
  | 'cumplimiento'
  | 'alta_disponibilidad'
  | 'ia'
  | 'busqueda'
  | 'correos'

export type PracticeId =
  | 'menor_privilegio'
  | 'savings_plans'
  | 'reservadas'
  | 'nivel_gratuito'
  | 'iac'
  | 'graviton'
  | 'responsabilidad'
  | 'soporte_business'
  | 'multi_region'
  | 'etiquetas'
  | 'game_day'
  | 'devops'
  | 'cache_agresiva'
  | 'eventos'
  | 'mvp'
  | 'pruebas_carga'
  | 'revision_wa'
  | 'startup_credits'
  | 'landing_zone'
  | 'region_cercana'
  | 'monitoreo_sintetico'

export type UpgradeId = 'ec2_nueva_gen' | 'lambda_cuota' | 'cloudfront_ttl'

export type BossId =
  | 'black_friday'
  | 'factura'
  | 'falla_az'
  | 'auditoria'
  | 'region_caida'
  | 'savings_vencido'
  | 'ceo_blog'
  | 'mundo_reves'

export type DeckId = 'startup' | 'corporativo' | 'fintech'

/** Condición del cliente: castiga una especialización concreta durante el contrato. */
export type ConditionId =
  | 'cuota_concurrencia'
  | 'arranques_frio'
  | 'particion_caliente'
  | 'mantenimiento_rds'
  | 'conexiones_agotadas'
  | 'cambio_requisitos'
  | 'avalancha_fotos'
  | 'filtracion_datos'

export type DayEvent = 'campana' | 'viral' | 'feriado'

export type ComboId =
  | 'serverless'
  | 'estatico'
  | 'tres_capas'
  | 'contenedores'
  | 'desacoplado'
  | 'fanout'
  | 'orquestacion'
  | 'perimetro'
  | 'observabilidad'
  | 'cumplimiento'

export type CurveShape = 'estable' | 'creciente' | 'finde' | 'picos'

export interface CardInstance {
  uid: string
  id: CardId
  /** Configuraciones de esta carta (máximo 2 ranuras). */
  cfg?: ConfigId[]
}

export type Board = Record<Layer, CardInstance[]>

/** Mezcla de tráfico del cliente (fracciones que suman 1). */
export interface TrafficMix {
  reads: number
  writes: number
  bots: number
}

export interface Contract {
  clientId: string
  name: string
  emoji: string
  description: string
  kind: 'dinamico' | 'estatico'
  valuePerK: number
  requiredLayers: Layer[]
  requirements: Requirement[]
  demand: number[]
  events: (DayEvent | null)[]
  /** Eventos sorpresa por día (ocultos hasta que ocurren). */
  incidents: (IncidentId | null)[]
  target: number
  boss: BossId | null
  act: number
  index: number
  condition: ConditionId | null
  /** Requisito que agrega «Cambio de requisitos» desde `conditionDay`. */
  extraRequirement: Requirement | null
  /** Día (índice 0-5) en que golpea la condición, si aplica. */
  conditionDay: number
  mix: TrafficMix
  shape: CurveShape
}

/** Estado persistente de la partida que influye en la simulación. */
export interface Modifiers {
  practices: PracticeId[]
  upgrades: UpgradeId[]
  devopsStacks: number
  syntheticStacks: number
  /** Satisfacción que restan las cartas de deuda técnica en la mano. */
  debtPenalty: number
  team: TeamId[]
  /** Satisfacción acumulada por el Cuy de producción. */
  cuyStacks: number
}

export type NoteCode =
  | 'falta_capa'
  | 'sin_bd'
  | 'sin_s3'
  | 'colapso'
  | 'cuello_computo'
  | 'cuello_datos'
  | 'cola'
  | 'cola_perdida'
  | 'reintentos'
  | 'borde'
  | 'az_caida'
  | 'region_caida'
  | 'region_inmune'
  | 'bots'
  | 'expuesto'
  | 's3_zona'
  | 's3_glacier'
  | 'rds_sin_creditos'
  | 'bots_filtrados'
  | 'sin_costos'
  | 'ocioso'
  | 'requisito'
  | 'evento_campana'
  | 'evento_viral'
  | 'evento_feriado'
  | 'black_friday'
  | 'factura'
  | 'sin_creditos_cpu'
  | 'cond_cuota'
  | 'cond_frio'
  | 'cond_particion'
  | 'cond_mantenimiento'
  | 'cond_conexiones'
  | 'cond_requisito'
  | 'cond_fotos'
  | 'jefe_savings'
  | 'jefe_ceo'
  | 'jefe_reves'
  | 'equipo_pico'
  | 'equipo_tranquilo'
  | 'equipo_minimalista'
  | 'equipo_root'
  | 'cond_mitigada'
  | 'cache_lecturas'
  | 'bots_cobrados'
  | 'deuda_en_mano'

export interface DayResult {
  day: number
  demand: number
  event: DayEvent | null
  /** Bots extra (evento «Bots» o DDoS) sobre la demanda base. */
  junk: number
  reads: number
  writes: number
  bots: number
  botsBlocked: number
  edgeReads: number
  cacheReads: number
  servedReads: number
  servedWrites: number
  botsProcessed: number
  escalated: boolean
  edgeServed: number
  originDemand: number
  computeCap: number
  dbCap: number
  capacity: number
  collapsed: boolean
  served: number
  queuedOut: number
  lost: number
  recovered: number
  fixedCost: number
  varCost: number
  cost: number
  gross: number
  pillars: Pillar[]
  combos: ComboId[]
  unmet: Requirement[]
  satisfaction: number
  revenue: number
  penalty: number
  profit: number
  notes: NoteCode[]
  incident: boolean
  /** Evento sorpresa del día y cómo le fue a tu arquitectura. */
  incidentId: IncidentId | null
  incidentOutcome: IncidentOutcome | null
  /** Multa fija del evento sorpresa (ya incluida en `penalty`). */
  incidentFine: number
}

export type Phase = 'seleccion' | 'contrato' | 'revision' | 'tienda' | 'victoria' | 'derrota'

export interface RoundState {
  drawPile: CardInstance[]
  hand: CardInstance[]
  discard: CardInstance[]
  board: Board
  /** uids colocados en el despliegue actual (se pueden devolver a la mano). */
  placedNow: string[]
  deployIndex: number
  redesignsLeft: number
  days: DayResult[]
  queue: number
  /** Despliegue en el que se llamó a soporte (-1 si no se llamó). */
  supportAt: number
  /** Deudas pagadas (refactorizadas) en el despliegue actual: ocupan cupo. */
  refactorsNow: number
  /** El jugador escaló el SLA para los días 3–6. */
  escalated: boolean
}

export interface Reward {
  label: string
  amount: number
}

export interface Review {
  won: boolean
  forgiven: boolean
  bankrupt: boolean
  grossProfit: number
  auditPenalty: number
  /** Multa de condiciones al cierre (p. ej. Filtración de datos). */
  conditionPenalty: number
  profit: number
  target: number
  rewards: Reward[]
  cashBefore: number
  cashAfter: number
  /** Cartas de deuda técnica que entran al mazo por este contrato. */
  debtAdded: CardId[]
}

export interface IncidentRecord {
  id: IncidentId
  outcome: IncidentOutcome
}

export type ShopItem =
  | { kind: 'card'; cardId: CardId; cfg?: ConfigId[]; price: number; sold: boolean }
  | { kind: 'config'; configId: ConfigId; price: number; sold: boolean }
  | { kind: 'team'; teamId: TeamId; price: number; sold: boolean }
  | { kind: 'practice'; practiceId: PracticeId; price: number; sold: boolean }
  | { kind: 'upgrade'; upgradeId: UpgradeId; price: number; sold: boolean }

export interface ShopState {
  items: ShopItem[]
  rerolls: number
  removedCard: boolean
}

export interface ContractRecord {
  name: string
  emoji: string
  boss: BossId | null
  profit: number
  target: number
  won: boolean
  skipped?: boolean
}

/** Bono por delegar (saltar) un contrato normal en el Tablero de guardia. */
export type SkipBonus =
  | { kind: 'cash'; amount: number }
  | { kind: 'upgrade'; upgradeId: UpgradeId }
  | { kind: 'card'; cardId: CardId }

export interface RunState {
  seed: string
  deckId: DeckId
  act: number
  contractIndex: number
  phase: Phase
  deck: CardInstance[]
  practices: PracticeId[]
  upgrades: UpgradeId[]
  /** Caja de la empresa ($). Si queda en negativo al cerrar un contrato, quiebra. */
  cash: number
  errorBudget: number
  endReason: 'meta' | 'quiebra' | null
  totalProfit: number
  devopsStacks: number
  syntheticStacks: number
  uidCounter: number
  bosses: BossId[]
  contract: Contract
  /** Clientes ofrecidos en el Tablero de guardia (1 si es el incidente). */
  offers: Contract[]
  round: RoundState
  lastBoard: CardInstance[]
  review: Review | null
  shop: ShopState | null
  history: ContractRecord[]
  /** Eventos sorpresa de toda la partida (para el resumen por dominio del examen). */
  incidentLog: IncidentRecord[]
  /** El Equipo (máximo 5). */
  team: TeamId[]
  /**
   * Opciones desbloqueadas que cada carta elige en el tablero: tipos de instancia de EC2
   * y los interruptores Spot y Multi-AZ.
   */
  unlocked: ConfigId[]
  /** Satisfacción acumulada por el Cuy de producción. */
  cuyStacks: number
}
