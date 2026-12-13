import type {
  BossId,
  CardId,
  ComboId,
  CurveShape,
  DeckId,
  DayEvent,
  NoteCode,
  PracticeId,
  Requirement,
} from '../engine/types.ts'

// ---------- Balance general ----------
export const BALANCE = {
  handSize: 7,
  maxPerDeploy: 4,
  deploys: 3,
  daysPerDeploy: 2,
  redesigns: 2,
  redesignMax: 3,
  maxPractices: 5,
  slots: { borde: 2, computo: 2, datos: 2, integracion: 2, seguridad: 3 },
  slaPenaltyPerK: 0.5,
  collapseFactor: 2,
  queueCapacity: 200,
  stepFunctionsRecovery: 0.2,
  costPillarMaxRatio: 0.6,
  sustainabilityMinUse: 0.5,
  rightsizingMaxUse: 0.4,
  pillarBonus: 0.1,
  comboBonus: 0.3,
  unmetFactor: 0.5,
  startErrorBudget: 1,
  baseDemandByAct: [50, 110, 220],
  valueByAct: [1, 1.5, 2],
  // Calibrado con un bot miope (mediana ≈ 0,9): un humano que planifica debería superarlo.
  targetFactor: [
    [0.4, 0.5, 0.5],
    [0.7, 0.8, 0.8],
    [0.9, 1.0, 1.0],
  ],
  staticTargetMult: 0.6,
  reward: { contract: 3, boss: 5, maxOverBonus: 3, maxInterest: 3 },
  cardPrice: { inicial: 3, comun: 3, poco_comun: 5, rara: 7 },
  removePrice: 2,
  rerollBase: 2,
}

// ---------- Combos ----------
export interface ComboDef {
  id: ComboId
  name: string
  cards: string
  concept: string
}

export const COMBOS: Record<ComboId, ComboDef> = {
  serverless: {
    id: 'serverless',
    name: 'Serverless',
    cards: 'API Gateway + Lambda + DynamoDB',
    concept: 'Arquitectura sin servidores que administrar que escala y cobra por uso.',
  },
  estatico: {
    id: 'estatico',
    name: 'Sitio estático global',
    cards: 'CloudFront + S3',
    concept: 'Contenido estático en S3 distribuido por una CDN.',
  },
  tres_capas: {
    id: 'tres_capas',
    name: 'Tres capas',
    cards: 'ALB + EC2 + RDS',
    concept: 'Presentación, lógica y datos separados: el patrón web clásico.',
  },
  contenedores: {
    id: 'contenedores',
    name: 'Contenedores',
    cards: 'ALB + Fargate',
    concept: 'Servicio de contenedores balanceado y escalable.',
  },
  desacoplado: {
    id: 'desacoplado',
    name: 'Desacoplado',
    cards: 'SQS + cómputo',
    concept: 'Una cola entre componentes absorbe picos y aísla fallas.',
  },
  fanout: {
    id: 'fanout',
    name: 'Fan-out',
    cards: 'SNS + SQS',
    concept: 'Un evento se reparte a varias colas que procesan en paralelo.',
  },
  orquestacion: {
    id: 'orquestacion',
    name: 'Orquestación',
    cards: 'Step Functions + 2 Lambda',
    concept: 'Flujos de varias funciones coordinados con reintentos.',
  },
  perimetro: {
    id: 'perimetro',
    name: 'Perímetro',
    cards: 'CloudFront + WAF',
    concept: 'Protección en la entrada; Shield Standard viene incluido sin costo adicional.',
  },
  observabilidad: {
    id: 'observabilidad',
    name: 'Observabilidad',
    cards: 'CloudWatch + CloudTrail',
    concept: 'Métricas y auditoría: sabes qué pasa y quién lo hizo.',
  },
  cumplimiento: {
    id: 'cumplimiento',
    name: 'Cumplimiento',
    cards: 'IAM + KMS + CloudTrail',
    concept: 'Menor privilegio, cifrado y trazabilidad: la base de una auditoría.',
  },
}

// ---------- Requisitos ----------
export const REQUIREMENTS: Record<Requirement, { name: string; how: string }> = {
  archivos: { name: 'Archivos', how: 'S3' },
  relacional: { name: 'Relacional', how: 'RDS' },
  global: { name: 'Global', how: 'CloudFront' },
  usuarios: { name: 'Usuarios', how: 'Cognito' },
  asincrono: { name: 'Asíncrono', how: 'SQS o EventBridge' },
  tiempo_real: { name: 'Tiempo real', how: 'Kinesis' },
  analitica: { name: 'Analítica', how: 'S3 + Athena' },
  cumplimiento: { name: 'Cumplimiento', how: 'KMS + CloudTrail' },
  alta_disponibilidad: { name: 'Alta disponibilidad', how: 'Nada zonal sin Multi-AZ' },
}

// ---------- Clientes ----------
export interface ClientDef {
  id: string
  name: string
  emoji: string
  description: string
  kind: 'dinamico' | 'estatico'
  requirements: Requirement[]
  shape: CurveShape
  valueMult: number
  minAct: number
  maxAct: number
}

export const CLIENTS: ClientDef[] = [
  {
    id: 'blog',
    name: 'Blog personal',
    emoji: '📝',
    description: 'Una escritora quiere su blog estático rápido en todo el mundo.',
    kind: 'estatico',
    requirements: ['global'],
    shape: 'estable',
    valueMult: 0.8,
    minAct: 1,
    maxAct: 1,
  },
  {
    id: 'fotos',
    name: 'Tienda de fotos',
    emoji: '📸',
    description: 'Venta de fotos digitales con campañas de marketing.',
    kind: 'dinamico',
    requirements: ['archivos'],
    shape: 'picos',
    valueMult: 1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'clinica',
    name: 'Reservas de clínica',
    emoji: '🩺',
    description: 'Agenda de citas médicas con pacientes registrados.',
    kind: 'dinamico',
    requirements: ['relacional', 'usuarios'],
    shape: 'estable',
    valueMult: 1.1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'intranet',
    name: 'Intranet corporativa',
    emoji: '🏢',
    description: 'Portal interno con uso constante en horario laboral.',
    kind: 'dinamico',
    requirements: ['relacional'],
    shape: 'estable',
    valueMult: 1,
    minAct: 1,
    maxAct: 2,
  },
  {
    id: 'torneo',
    name: 'Torneo de videojuegos',
    emoji: '🎮',
    description: 'Inscripciones y resultados en vivo con jugadores de todo el mundo.',
    kind: 'dinamico',
    requirements: ['usuarios', 'global'],
    shape: 'picos',
    valueMult: 1.2,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'cursos',
    name: 'Plataforma de cursos',
    emoji: '🎓',
    description: 'Videos y materiales para estudiantes que crece cada semana.',
    kind: 'dinamico',
    requirements: ['archivos', 'usuarios'],
    shape: 'creciente',
    valueMult: 1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'mascotas',
    name: 'Red social de mascotas',
    emoji: '🐶',
    description: 'Fotos de mascotas que se procesan en segundo plano.',
    kind: 'dinamico',
    requirements: ['archivos', 'asincrono'],
    shape: 'finde',
    valueMult: 1,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'delivery',
    name: 'Delivery en vivo',
    emoji: '🛵',
    description: 'Seguimiento de repartidores en el mapa en tiempo real.',
    kind: 'dinamico',
    requirements: ['tiempo_real', 'asincrono'],
    shape: 'finde',
    valueMult: 1.2,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'ventas',
    name: 'Panel de ventas',
    emoji: '📊',
    description: 'Reportes de ventas sobre archivos históricos.',
    kind: 'dinamico',
    requirements: ['analitica'],
    shape: 'estable',
    valueMult: 1.1,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'fintech',
    name: 'Billetera digital',
    emoji: '💳',
    description: 'Pagos entre personas: regulada y sin margen para caídas.',
    kind: 'dinamico',
    requirements: ['cumplimiento', 'relacional', 'alta_disponibilidad'],
    shape: 'creciente',
    valueMult: 1.4,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'streaming',
    name: 'Streaming deportivo',
    emoji: '⚽',
    description: 'Marcadores y estadísticas en vivo durante la final.',
    kind: 'dinamico',
    requirements: ['global', 'tiempo_real'],
    shape: 'picos',
    valueMult: 1.3,
    minAct: 3,
    maxAct: 3,
  },
  {
    id: 'marketplace',
    name: 'Marketplace',
    emoji: '🛒',
    description: 'Vendedores, compradores y pedidos que se procesan en cola.',
    kind: 'dinamico',
    requirements: ['relacional', 'usuarios', 'asincrono'],
    shape: 'creciente',
    valueMult: 1.3,
    minAct: 3,
    maxAct: 3,
  },
]

// ---------- Eventos de día ----------
export const EVENTS: Record<DayEvent, { name: string; emoji: string; factor: number; minAct: number }> = {
  campana: { name: 'Campaña', emoji: '📣', factor: 3, minAct: 1 },
  viral: { name: 'Viral', emoji: '🔥', factor: 5, minAct: 2 },
  feriado: { name: 'Feriado', emoji: '🏖️', factor: 0.3, minAct: 1 },
  bots: { name: 'Bots', emoji: '🤖', factor: 1, minAct: 2 },
}

export const BOTS_JUNK = 100

// ---------- Jefes ----------
export interface BossDef {
  id: BossId
  name: string
  emoji: string
  rule: string
  counters: string
  concept: string
}

export const BOSSES: Record<BossId, BossDef> = {
  black_friday: {
    id: 'black_friday',
    name: 'Black Friday',
    emoji: '🛍️',
    rule: 'La demanda se multiplica ×4 los días 4 y 5.',
    counters: 'Lambda, SQS, API Gateway, Auto Scaling, CloudFront',
    concept: 'Elasticidad: la capacidad debe seguir a la demanda, no al revés.',
  },
  factura: {
    id: 'factura',
    name: 'Factura sorpresa',
    emoji: '🧾',
    rule: 'Todos los costos fijos ×1,5 durante el contrato.',
    counters: 'Serverless, Savings Plans, Trusted Advisor',
    concept: 'Pago por uso: lo aprovisionado se cobra aunque no se use.',
  },
  falla_az: {
    id: 'falla_az',
    name: 'Falla de una zona de disponibilidad',
    emoji: '⚡',
    rule: 'El día 3 (y el 4 sin CloudWatch) lo zonal sin Multi-AZ da capacidad 0.',
    counters: 'Multi-AZ, S3, DynamoDB, Lambda, SQS, Fargate con ALB',
    concept: 'Los servicios regionales se replican en varias AZ; lo zonal cae con su zona.',
  },
  auditoria: {
    id: 'auditoria',
    name: 'Auditoría de seguridad',
    emoji: '🕵️',
    rule: 'Sin IAM + KMS + CloudTrail al cierre pierdes el 30 % de la ganancia. Seguridad cuenta doble.',
    counters: 'Combo Cumplimiento, GuardDuty',
    concept: 'AWS Artifact entrega los informes de AWS; los controles de tu carga son tuyos.',
  },
  region_caida: {
    id: 'region_caida',
    name: 'Región caída',
    emoji: '🌋',
    rule: 'El día 4 (y el 5 sin CloudWatch) toda la capacidad es 0, salvo Route 53 + Multi-Región.',
    counters: 'Route 53 + Multi-Región, AWS Backup, CloudFront (su caché sigue sirviendo)',
    concept: 'Recuperación ante desastres entre regiones con conmutación por error de DNS.',
  },
}

export const BOSS_POOL: BossId[][] = [
  ['black_friday', 'factura'],
  ['falla_az', 'auditoria'],
  ['region_caida'],
]

// ---------- Mazos iniciales ----------
export interface DeckDef {
  id: DeckId
  name: string
  emoji: string
  description: string
  cards: CardId[]
  credits: number
  practices: PracticeId[]
  extraSecuritySlot: boolean
  valueMult: number
}

export const DECKS: Record<DeckId, DeckDef> = {
  startup: {
    id: 'startup',
    name: 'Startup',
    emoji: '🚀',
    description: 'Todo serverless y poco dinero. Empieza con Créditos de startup.',
    cards: [
      'apigateway',
      'lambda',
      'lambda',
      'dynamodb',
      's3',
      'sqs',
      'iam',
      'cloudwatch',
      'cloudfront',
      'cognito',
    ],
    credits: 2,
    practices: ['startup_credits'],
    extraSecuritySlot: false,
    valueMult: 1,
  },
  corporativo: {
    id: 'corporativo',
    name: 'Corporativo',
    emoji: '🏢',
    description: 'Servidores y bases relacionales, con más presupuesto inicial.',
    cards: ['alb', 'ec2', 'rds', 'dynamodb', 's3', 'sqs', 'iam', 'cloudwatch', 'apigateway', 'lambda'],
    credits: 6,
    practices: [],
    extraSecuritySlot: false,
    valueMult: 1,
  },
  fintech: {
    id: 'fintech',
    name: 'Fintech',
    emoji: '🏦',
    description: '+1 cupo de Seguridad y contratos que pagan ×1,2, pero desde el acto 2 piden cumplimiento.',
    cards: ['alb', 'ec2', 'lambda', 'rds', 'dynamodb', 's3', 'iam', 'kms', 'cloudtrail', 'cloudwatch'],
    credits: 4,
    practices: [],
    extraSecuritySlot: true,
    valueMult: 1.2,
  },
}

// ---------- Textos de la revisión de arquitectura ----------
export const NOTES: Record<NoteCode, { title: string; text: string }> = {
  falta_capa: {
    title: '502 Bad Gateway',
    text: 'Faltaba una capa obligatoria: sin entrada, cómputo o datos no hay servicio.',
  },
  sin_bd: {
    title: 'Sin base de datos',
    text: 'S3 guarda archivos, pero una aplicación dinámica necesita una base de datos (RDS o DynamoDB).',
  },
  sin_s3: {
    title: 'Sin almacenamiento estático',
    text: 'Un sitio estático se sirve desde S3.',
  },
  colapso: {
    title: 'Colapso por sobrecarga',
    text: 'La demanda duplicó tu capacidad de cómputo y nada la contuvo: sin throttling (API Gateway) ni cola (SQS), la sobrecarga provoca fallas en cascada.',
  },
  cuello_computo: {
    title: 'Cuello de botella en cómputo',
    text: 'Tu cómputo no alcanzó para la demanda. Elasticidad (Lambda, Auto Scaling) o más capacidad lo resuelven.',
  },
  cuello_datos: {
    title: 'Cuello de botella en datos',
    text: 'La base de datos limitó todo el sistema: el componente más lento manda. Una caché o una base elástica ayudan.',
  },
  cola: {
    title: 'La cola absorbió el pico',
    text: 'SQS guardó el exceso para atenderlo después: a cambio de latencia, no se pierden solicitudes.',
  },
  cola_perdida: {
    title: 'Cola sin tiempo',
    text: 'El contrato terminó con mensajes en cola: una cola solo sirve si luego hay capacidad para vaciarla.',
  },
  reintentos: {
    title: 'Reintentos',
    text: 'Step Functions reintentó solicitudes fallidas y recuperó parte de las pérdidas.',
  },
  borde: {
    title: 'Servido desde la CDN',
    text: 'CloudFront atendió parte del tráfico desde caché sin tocar tu origen.',
  },
  az_caida: {
    title: 'Zona de disponibilidad caída',
    text: 'EC2, RDS y ElastiCache viven en una AZ: sin Multi-AZ cayeron con ella. S3, DynamoDB, Lambda y SQS son regionales y siguieron.',
  },
  region_caida: {
    title: 'Región caída',
    text: 'Toda la región dejó de responder. Solo una arquitectura multirregión con conmutación por error (Route 53) lo evita.',
  },
  region_inmune: {
    title: 'Conmutación por error',
    text: 'Route 53 desvió el tráfico a la región secundaria.',
  },
  spot_interrumpida: {
    title: 'Instancia Spot interrumpida',
    text: 'AWS recuperó la capacidad Spot: es barata, pero puede desaparecer.',
  },
  bots: {
    title: 'Tráfico de bots',
    text: 'Solicitudes basura consumieron capacidad sin generar ingresos. AWS WAF las habría filtrado.',
  },
  bots_filtrados: {
    title: 'Bots bloqueados',
    text: 'AWS WAF filtró el tráfico malicioso antes de que consumiera capacidad.',
  },
  sin_costos: {
    title: 'Costo alto para lo que se vendió',
    text: 'El costo superó el 60 % de lo facturado: perdiste el pilar de Optimización de costos.',
  },
  ocioso: {
    title: 'Capacidad ociosa',
    text: 'Pagaste capacidad fija que no se usó ni a la mitad: perdiste el pilar de Sostenibilidad.',
  },
  requisito: {
    title: 'Requisito incumplido',
    text: 'El cliente pidió algo que tu arquitectura no ofrece: la Satisfacción se reduce a la mitad.',
  },
  evento_campana: {
    title: 'Campaña de marketing',
    text: 'La demanda se triplicó por un día.',
  },
  evento_viral: {
    title: '¡Viral!',
    text: 'La demanda se quintuplicó por un día.',
  },
  evento_feriado: {
    title: 'Feriado',
    text: 'Poca demanda: la capacidad fija quedó ociosa.',
  },
  black_friday: {
    title: 'Black Friday',
    text: 'Demanda ×4: solo lo elástico o desacoplado aguanta sin perder ventas.',
  },
  factura: {
    title: 'Factura sorpresa',
    text: 'Los costos fijos subieron un 50 %: lo aprovisionado se paga aunque no se use.',
  },
}
