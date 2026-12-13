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
}

/** Estado persistente de la partida que influye en la simulación. */
export interface Modifiers {
  practices: PracticeId[]
  upgrades: UpgradeId[]
  devopsStacks: number
  syntheticStacks: number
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

export interface DayResult {
  day: number
  demand: number
  event: DayEvent | null
  junk: number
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
}

export interface Reward {
  label: string
  amount: number
}

export interface Review {
  won: boolean
  forgiven: boolean
  grossProfit: number
  auditPenalty: number
  profit: number
  target: number
  rewards: Reward[]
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
  | { kind: 'credits'; amount: number }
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
  credits: number
  errorBudget: number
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
