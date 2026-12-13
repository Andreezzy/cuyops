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

export type Rarity = 'inicial' | 'comun' | 'poco_comun' | 'rara'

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

export type PracticeId =
  | 'multi_az'
  | 'auto_scaling'
  | 'menor_privilegio'
  | 'savings_plans'
  | 'reservadas'
  | 'spot'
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
  | 'backup'
  | 'startup_credits'
  | 'landing_zone'
  | 'region_cercana'
  | 'monitoreo_sintetico'

export type UpgradeId =
  | 'ec2_nueva_gen'
  | 'rds_replica'
  | 'lambda_cuota'
  | 'dynamo_aprovisionada'
  | 'cloudfront_ttl'
  | 's3_tiering'

export type BossId = 'black_friday' | 'factura' | 'falla_az' | 'auditoria' | 'region_caida'

export type DeckId = 'startup' | 'corporativo' | 'fintech'

/** Condición del cliente: castiga una especialización concreta durante el contrato. */
export type ConditionId =
  | 'cuota_concurrencia'
  | 'arranques_frio'
  | 'particion_caliente'
  | 'mantenimiento_rds'
  | 'conexiones_agotadas'
  | 'incidente_servicio'
  | 'despliegue_defectuoso'
  | 'cambio_requisitos'
  | 'ddos'
  | 'avalancha_fotos'
  | 'filtracion_datos'

export type DayEvent = 'campana' | 'viral' | 'feriado' | 'bots'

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
  target: number
  boss: BossId | null
  act: number
  index: number
  condition: ConditionId | null
  /** Servicio afectado por «Incidente de servicio». */
  conditionTarget: CardId | null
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
  | 'spot_interrumpida'
  | 'bots'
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
  | 'cond_incidente'
  | 'cond_despliegue'
  | 'cond_requisito'
  | 'cond_ddos'
  | 'cond_fotos'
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

export type ShopItem =
  | { kind: 'card'; cardId: CardId; price: number; sold: boolean }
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
}
