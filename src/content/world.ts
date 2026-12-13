import type {
  BossId,
  CardId,
  ComboId,
  ConfigId,
  ConditionId,
  CurveShape,
  DeckId,
  TrafficMix,
  DayEvent,
  NoteCode,
  PracticeId,
  Requirement,
} from '../engine/types.ts'

// ---------- Balance general ----------
export const BALANCE = {
  handSize: 6,
  maxPerDeploy: 4,
  deploys: 3,
  daysPerDeploy: 2,
  redesigns: 2,
  redesignMax: 3,
  maxPractices: 5,
  slots: { borde: 2, computo: 2, datos: 2, integracion: 2, seguridad: 3 },
  slaPenaltyPerK: 0.5,
  /**
   * Instancias de rendimiento ampliable (EC2 t, RDS db.t) en modo ilimitado, el de AWS por defecto:
   * si en el día atienden más que su base, no pierden capacidad, pero pagan créditos de CPU excedentes.
   */
  burstBaseline: 60,
  burstSurplusEc2: 9,
  burstSurplusRds: 8,
  /** S3: guardar (cada mil escrituras) cuesta más que servir (cada mil lecturas, `CARDS.s3.variable`). */
  s3WritePerK: 0.1,
  collapseFactor: 2,
  queueCapacity: 200,
  stepFunctionsRecovery: 0.2,
  costPillarMaxRatio: 0.6,
  sustainabilityMinUse: 0.5,
  rightsizingMaxUse: 0.4,
  pillarBonus: 0.05,
  comboBonus: 0.15,
  unmetFactor: 0.5,
  startErrorBudget: 1,
  baseDemandByAct: [50, 110, 220],
  valueByAct: [1, 1.5, 2],
  // Calibrado con un bot miope (mediana ≈ 0,9): un humano que planifica debería superarlo.
  targetFactor: [
    [0.8, 0.95, 1.4],
    [1.3, 1.8, 2.2],
    [1.6, 2, 1.3],
  ],
  staticTargetMult: 0.6,
  // Caja única ($). Los precios de la tienda están en «unidades» × priceUnit × multiplicador del acto.
  priceUnit: 25,
  actPriceMult: [1, 2.5, 6],
  cardPrice: { inicial: 3, comun: 3, poco_comun: 5, rara: 7, legendaria: 10 },
  configPrice: { comun: 2, poco_comun: 3, rara: 4, legendaria: 6 },
  /** Probabilidad de rareza en la tienda por acto: común, poco común, rara, legendaria. */
  rarityOdds: [
    [0.7, 0.25, 0.05, 0],
    [0.5, 0.35, 0.13, 0.02],
    [0.35, 0.35, 0.25, 0.05],
  ],
  /** Probabilidad de evento sorpresa por día, por acto (el primer contrato usa la mitad). */
  incidentChance: [0.2, 0.33, 0.45],
  /** Multa base de un evento sorpresa ($ × acto). */
  incidentFine: 15,
  /** Bots extra de los eventos «Ola de bots» y «DDoS» (miles × acto). */
  botWave: 60,
  ddosWave: 150,
  upgradePrice: 3,
  removePrice: 2,
  rerollBase: 2,
  supportPrice: 1,
  /** Bono del cliente al cumplir: % de la meta. */
  clientBonus: 0.2,
  tagsBonus: 0.1,
  budgetsBonus: 0.05,
  startupCredits: 40,
  startupContracts: 3,
  /** Escalar SLA: pago y multas desde el día 3. */
  slaPayMult: 1.5,
  slaPenaltyMult: 3,
  /** Refactorizar una deuda cuesta esta cantidad de unidades de precio. */
  refactorPrice: 1,
  /** Probabilidad de que un contrato normal traiga condición, por acto. */
  conditionChance: [0.6, 1, 1],
}

/** Precio en $ de algo que vale `units` unidades en un acto (la tienda, refactorizar, desmantelar…). */
export function priceForAct(act: number, units: number): number {
  return Math.round(units * BALANCE.priceUnit * (BALANCE.actPriceMult[act - 1] ?? 1))
}

/** «$25 / $63 / $150»: el precio en los actos 1, 2 y 3. */
export function pricesByActText(units: number): string {
  return BALANCE.actPriceMult.map((_, i) => `$${priceForAct(i + 1, units)}`).join(' / ')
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
/**
 * Requisitos del cliente. `need` es lo que pide en sus palabras (lo que ve el jugador);
 * `how` nombra los servicios que lo cumplen y solo se revela si se llama a soporte.
 */
export const REQUIREMENTS: Record<Requirement, { name: string; need: string; how: string }> = {
  archivos: { name: 'Archivos', need: 'Guardar y servir archivos: fotos, videos o documentos.', how: 'S3' },
  relacional: { name: 'Relacional', need: 'Datos con relaciones entre sí y transacciones (SQL).', how: 'RDS o Aurora' },
  global: { name: 'Global', need: 'Usuarios en todo el mundo que esperan que cargue rápido.', how: 'CloudFront' },
  usuarios: { name: 'Usuarios', need: 'Cuentas de usuario con registro e inicio de sesión.', how: 'Cognito' },
  asincrono: { name: 'Asíncrono', need: 'Tareas que pueden esperar y hacerse en segundo plano.', how: 'SQS o EventBridge' },
  tiempo_real: { name: 'Tiempo real', need: 'Datos que llegan en flujo continuo y se procesan al instante.', how: 'Kinesis' },
  analitica: { name: 'Analítica', need: 'Consultas sobre grandes volúmenes de datos históricos.', how: 'S3 + Athena, o EC2 tipo i' },
  cumplimiento: { name: 'Cumplimiento', need: 'Regulación: datos cifrados y registro de cada acción.', how: 'KMS + CloudTrail' },
  alta_disponibilidad: { name: 'Alta disponibilidad', need: 'No puede caerse aunque falle una zona de disponibilidad.', how: 'Multi-AZ en cada EC2, RDS y ElastiCache' },
  ia: { name: 'IA', need: 'Un modelo de IA que genera o analiza contenido.', how: 'EC2 tipo g (GPU) o Bedrock' },
  busqueda: { name: 'Búsqueda', need: 'Búsqueda de texto con filtros sobre muchos registros.', how: 'OpenSearch' },
  correos: { name: 'Correos', need: 'Enviar correos a sus usuarios.', how: 'SES' },
}

// ---------- Clientes ----------
/** Sin mezcla definida, todo el tráfico se trata como lecturas. */
export const DEFAULT_MIX: TrafficMix = { reads: 1, writes: 0, bots: 0 }

export interface ClientDef {
  id: string
  name: string
  emoji: string
  description: string
  kind: 'dinamico' | 'estatico'
  requirements: Requirement[]
  shape: CurveShape
  mix: TrafficMix
  valueMult: number
  minAct: number
  maxAct: number
}

export const CLIENTS: ClientDef[] = [
  {
    id: 'blog',
    name: 'Blog personal',
    emoji: '📝',
    description: 'Una escritora con lectores en varios países quiere que su blog cargue rápido en todas partes. Solo publica páginas y fotos: no hay cuentas ni formularios.',
    kind: 'estatico',
    requirements: ['global'],
    shape: 'estable',
    mix: { reads: 0.9, writes: 0.1, bots: 0 },
    valueMult: 0.8,
    minAct: 1,
    maxAct: 1,
  },
  {
    id: 'fotos',
    name: 'Tienda de fotos',
    emoji: '📸',
    description: 'Una tienda vende fotos digitales en alta resolución y lanza campañas que traen picos de visitas. Los clientes descargan los archivos después de comprar.',
    kind: 'dinamico',
    requirements: ['archivos'],
    shape: 'picos',
    mix: { reads: 0.65, writes: 0.35, bots: 0 },
    valueMult: 1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'clinica',
    name: 'Reservas de clínica',
    emoji: '🩺',
    description: 'Una clínica quiere que sus pacientes creen una cuenta y reserven citas. Cada cita une paciente, médico y horario, y no puede quedar duplicada.',
    kind: 'dinamico',
    requirements: ['relacional', 'usuarios'],
    shape: 'estable',
    mix: { reads: 0.5, writes: 0.5, bots: 0 },
    valueMult: 1.1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'intranet',
    name: 'Intranet corporativa',
    emoji: '🏢',
    description: 'Portal de RR. HH. para 500 empleados que consultan vacaciones y nóminas en horario laboral. Empleados, áreas y pagos están relacionados entre sí.',
    kind: 'dinamico',
    requirements: ['relacional'],
    shape: 'estable',
    mix: { reads: 0.7, writes: 0.3, bots: 0 },
    valueMult: 1,
    minAct: 1,
    maxAct: 2,
  },
  {
    id: 'torneo',
    name: 'Torneo de videojuegos',
    emoji: '🎮',
    description: 'Un torneo en línea recibe inscripciones de jugadores de todo el mundo, cada uno con su cuenta. Los resultados se publican en vivo y hay días de mucho tráfico.',
    kind: 'dinamico',
    requirements: ['usuarios', 'global'],
    shape: 'picos',
    mix: { reads: 0.8, writes: 0.2, bots: 0 },
    valueMult: 1.2,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'cursos',
    name: 'Plataforma de cursos',
    emoji: '🎓',
    description: 'Una academia sube videos y materiales que sus estudiantes ven con su cuenta. Cada semana se inscriben más alumnos.',
    kind: 'dinamico',
    requirements: ['archivos', 'usuarios'],
    shape: 'creciente',
    mix: { reads: 0.85, writes: 0.15, bots: 0 },
    valueMult: 1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'mascotas',
    name: 'Red social de mascotas',
    emoji: '🐶',
    description: 'Una red social donde la gente sube fotos de sus mascotas. Los filtros y las miniaturas pueden generarse unos minutos después, sin que el usuario espere.',
    kind: 'dinamico',
    requirements: ['archivos', 'asincrono'],
    shape: 'finde',
    mix: { reads: 0.5, writes: 0.5, bots: 0 },
    valueMult: 1,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'delivery',
    name: 'Delivery en vivo',
    emoji: '🛵',
    description: 'Una app muestra a los repartidores moviéndose en el mapa con datos que llegan cada segundo. Los avisos a los restaurantes pueden procesarse sin apuro.',
    kind: 'dinamico',
    requirements: ['tiempo_real', 'asincrono'],
    shape: 'finde',
    mix: { reads: 0.3, writes: 0.7, bots: 0 },
    valueMult: 1.2,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'ventas',
    name: 'Panel de ventas',
    emoji: '📊',
    description: 'Un panel de reportes consulta años de ventas guardadas en archivos históricos. Los gerentes lo revisan cada mañana.',
    kind: 'dinamico',
    requirements: ['analitica'],
    shape: 'estable',
    mix: { reads: 0.8, writes: 0.2, bots: 0 },
    valueMult: 1.1,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'fintech',
    name: 'Billetera digital',
    emoji: '💳',
    description: 'Una billetera para enviar dinero entre personas. Está regulada: los datos van cifrados y cada acción queda registrada. Cuentas y movimientos se relacionan entre sí, y no puede caerse aunque falle una zona.',
    kind: 'dinamico',
    requirements: ['cumplimiento', 'relacional', 'alta_disponibilidad'],
    shape: 'creciente',
    mix: { reads: 0.15, writes: 0.85, bots: 0 },
    valueMult: 1.4,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'editor_ia',
    name: 'Editor de fotos con IA',
    emoji: '',
    description: 'Una app retoca las fotos de sus usuarios con un modelo de IA. Hay que guardar las fotos originales y las editadas.',
    kind: 'dinamico',
    requirements: ['ia', 'archivos'],
    shape: 'picos',
    mix: { reads: 0.45, writes: 0.55, bots: 0 },
    valueMult: 1.6,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'newsletter',
    name: 'Boletín de ofertas',
    emoji: '',
    description: 'Una tienda envía ofertas por correo a sus suscriptores y recibe visitas cada vez que sale un boletín. Las imágenes de las ofertas quedan publicadas en su web.',
    kind: 'dinamico',
    requirements: ['correos', 'archivos'],
    shape: 'picos',
    mix: { reads: 0.8, writes: 0.2, bots: 0 },
    valueMult: 1.1,
    minAct: 1,
    maxAct: 3,
  },
  {
    id: 'empleos',
    name: 'Bolsa de empleo',
    emoji: '',
    description: 'Miles de avisos de empleo que la gente filtra por cargo, ciudad y sueldo. Para postular hace falta una cuenta.',
    kind: 'dinamico',
    requirements: ['busqueda', 'usuarios'],
    shape: 'estable',
    mix: { reads: 0.85, writes: 0.15, bots: 0 },
    valueMult: 1.25,
    minAct: 2,
    maxAct: 3,
  },
  {
    id: 'streaming',
    name: 'Streaming deportivo',
    emoji: '⚽',
    description: 'Marcadores y estadísticas en vivo de la final, con fanáticos de todo el mundo. Los datos de cada jugada llegan al instante.',
    kind: 'dinamico',
    requirements: ['global', 'tiempo_real'],
    shape: 'picos',
    mix: { reads: 0.95, writes: 0.05, bots: 0 },
    valueMult: 1.3,
    minAct: 3,
    maxAct: 3,
  },
  {
    id: 'marketplace',
    name: 'Marketplace',
    emoji: '🛒',
    description: 'Vendedores y compradores con cuenta publican y compran productos. Pedidos, productos y pagos se relacionan, y confirmar un pedido puede tardar unos segundos sin que el comprador espere.',
    kind: 'dinamico',
    requirements: ['relacional', 'usuarios', 'asincrono'],
    shape: 'creciente',
    mix: { reads: 0.6, writes: 0.4, bots: 0 },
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
}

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
    rule: 'El día 3 (y el 4 sin CloudWatch) cae una zona de disponibilidad: lo que viva solo en ella deja de responder.',
    counters: 'Multi-AZ en EC2, RDS y ElastiCache; DynamoDB, Lambda, SQS, Fargate con ALB',
    concept: 'Los servicios regionales se replican en varias AZ; lo zonal cae con su zona.',
  },
  auditoria: {
    id: 'auditoria',
    name: 'Auditoría de seguridad',
    emoji: '🕵️',
    rule: 'Al cierre, cada control que falte cuesta el 10 % de la ganancia: IAM con MFA, KMS con rotación, CloudTrail y RDS cifrada. Seguridad cuenta doble.',
    counters: 'Configuraciones MFA, Rotación y Cifrado; CloudTrail; GuardDuty (multa a la mitad)',
    concept: 'AWS Artifact entrega los informes de AWS; los controles de tu carga son tuyos.',
  },
  region_caida: {
    id: 'region_caida',
    name: 'Región caída',
    emoji: '🌋',
    rule: 'El día 4 (y el 5 sin CloudWatch) cae toda tu región.',
    counters: 'Route 53 + Multi-Región, Tablas globales de DynamoDB o Replicación de S3',
    concept: 'Recuperación ante desastres entre regiones con conmutación por error de DNS.',
  },
  savings_vencido: {
    id: 'savings_vencido',
    name: 'Venció tu descuento',
    emoji: '💸',
    rule: 'Lo que más usas cuesta ×3: el servicio más repetido de tu tablero triplica su costo fijo.',
    counters: 'Variedad de servicios, cómputo elástico',
    concept: 'Los descuentos por compromiso vencen. Depender de una sola pieza también es un riesgo de costos.',
  },
  ceo_blog: {
    id: 'ceo_blog',
    name: 'El CEO leyó un blog',
    emoji: '📰',
    rule: 'Desde el día 3, con menos de 6 cartas en el tablero la Satisfacción cae a la mitad.',
    counters: 'Cartas baratas, Integración y Seguridad',
    concept: 'Complejidad accidental: más piezas no es mejor arquitectura, pero a veces el cliente la exige.',
  },
  mundo_reves: {
    id: 'mundo_reves',
    name: 'Mundo al revés (ficción)',
    emoji: '🙃',
    rule: 'Las lecturas se vuelven escrituras y las escrituras, lecturas.',
    counters: 'Bases que escriben bien (DynamoDB), SQS; las cachés dejan de servir',
    concept: 'Ficción. En la vida real se elige la base de datos según el patrón de acceso: cuántas lecturas y cuántas escrituras.',
  },
}

export const BOSS_POOL: BossId[][] = [
  ['black_friday', 'ceo_blog'],
  ['falla_az', 'auditoria', 'factura', 'savings_vencido', 'mundo_reves'],
  ['region_caida'],
]

// ---------- Mazos iniciales ----------
/** Una carta del mazo inicial, con o sin configuraciones. */
export type DeckCard = CardId | { id: CardId; cfg: ConfigId[] }

export interface DeckDef {
  id: DeckId
  name: string
  emoji: string
  description: string
  cards: DeckCard[]
  cash: number
  practices: PracticeId[]
  extraSecuritySlot: boolean
  valueMult: number
  difficulty: 'Fácil' | 'Normal' | 'Difícil'
}

export const deckCardId = (card: DeckCard): CardId => (typeof card === 'string' ? card : card.id)

/**
 * Todos empiezan con la misma arquitectura base, sin configuraciones: lo que se mejora se compra
 * en la tienda. El mazo solo cambia la caja inicial y una ventaja.
 */
const EC2_T: DeckCard = { id: 'ec2', cfg: ['tipo_t'] }
const BASE_DECK: DeckCard[] = ['alb', EC2_T, EC2_T, 'rds', 's3', 'sqs', 'iam', 'cloudwatch']

export const DECKS: Record<DeckId, DeckDef> = {
  startup: {
    id: 'startup',
    name: 'Startup',
    emoji: '🚀',
    description: 'Caja chica, pero con Créditos de startup: +$40 en cada uno de los 3 primeros contratos.',
    cards: BASE_DECK,
    cash: 100,
    practices: ['startup_credits'],
    extraSecuritySlot: false,
    valueMult: 1,
    difficulty: 'Normal',
  },
  corporativo: {
    id: 'corporativo',
    name: 'Corporativo',
    emoji: '🏢',
    description: 'Más caja y +1 cupo de Seguridad para desplegar más controles.',
    cards: BASE_DECK,
    cash: 150,
    practices: [],
    extraSecuritySlot: true,
    valueMult: 1,
    difficulty: 'Fácil',
  },
  fintech: {
    id: 'fintech',
    name: 'Fintech',
    emoji: '🏦',
    description: 'Sus clientes pagan ×1,3, pero desde el acto 2 todos piden cumplimiento (KMS + CloudTrail).',
    cards: BASE_DECK,
    cash: 120,
    practices: [],
    extraSecuritySlot: false,
    valueMult: 1.3,
    difficulty: 'Difícil',
  },
}

// ---------- Condiciones del cliente ----------
export interface ConditionDef {
  id: ConditionId
  name: string
  effect: string
  concept: string
  counters: string
  minAct: number
}

export const CONDITIONS: Record<ConditionId, ConditionDef> = {
  cuota_concurrencia: {
    id: 'cuota_concurrencia',
    name: 'Cuota de concurrencia',
    effect: 'Cada Lambda escala solo hasta 100k.',
    concept: 'Lambda tiene una cuota de ejecuciones simultáneas por cuenta y región.',
    counters: 'SQS, Fargate, EC2, mejora «Aumento de cuota»',
    minAct: 1,
  },
  arranques_frio: {
    id: 'arranques_frio',
    name: 'Arranques en frío',
    effect: 'El cliente exige baja latencia: cada Lambda que arranque en frío resta 0,3 de Satisfacción.',
    concept: 'Una función que no se usó hace rato tarda en iniciar (cold start).',
    counters: 'Concurrencia aprovisionada, Fargate, EC2',
    minAct: 1,
  },
  particion_caliente: {
    id: 'particion_caliente',
    name: 'Partición caliente',
    effect: 'Casi todas las solicitudes van a la misma clave: DynamoDB rinde al 40 %.',
    concept: 'Si muchas solicitudes van a la misma clave, esa partición se satura.',
    counters: 'Claves con sufijo, DAX, ElastiCache, RDS',
    minAct: 1,
  },
  mantenimiento_rds: {
    id: 'mantenimiento_rds',
    name: 'Mantenimiento de RDS',
    effect: 'El día 4 una ventana de mantenimiento reinicia tu RDS.',
    concept: 'Las ventanas de mantenimiento reinician instancias Single-AZ.',
    counters: 'Multi-AZ en la RDS, DynamoDB',
    minAct: 1,
  },
  conexiones_agotadas: {
    id: 'conexiones_agotadas',
    name: 'Conexiones agotadas',
    effect: 'Con Lambda y RDS, la capacidad de RDS baja a la mitad.',
    concept: 'Cada Lambda abre su propia conexión y la base de datos se queda sin conexiones.',
    counters: 'RDS Proxy (configuración de RDS), Fargate, EC2, DynamoDB',
    minAct: 1,
  },
  cambio_requisitos: {
    id: 'cambio_requisitos',
    name: 'Cambio de requisitos',
    effect: 'Desde el día 3 el cliente exige un requisito nuevo.',
    concept: 'El alcance cambia a mitad del proyecto; la arquitectura debe adaptarse.',
    counters: 'Mazo variado, guardar rediseños',
    minAct: 1,
  },
  avalancha_fotos: {
    id: 'avalancha_fotos',
    name: 'Avalancha de fotos',
    effect: 'Los usuarios suben muchísimo: S3 cuesta ×4.',
    concept: 'El almacenamiento crece sin control si no hay políticas de ciclo de vida.',
    counters: 'Una clase de S3 más barata: Intelligent-Tiering, Standard-IA, One Zone-IA o Glacier',
    minAct: 1,
  },
  filtracion_datos: {
    id: 'filtracion_datos',
    name: 'Filtración de datos',
    effect: 'Al cierre pierdes el 30 % de la ganancia si no proteges los datos.',
    concept: 'Datos sensibles sin cifrar o sin control de acceso terminan expuestos.',
    counters: 'RDS cifrada, KMS + IAM, o Macie',
    minAct: 1,
  },
}

// ---------- Textos de la revisión de arquitectura ----------
export const NOTES: Record<NoteCode, { title: string; text: string }> = {
  falta_capa: {
    title: '502 Bad Gateway',
    text: 'Faltaba una capa obligatoria: sin cómputo o sin datos no hay servicio.',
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
    title: 'La cola absorbió escrituras',
    text: 'SQS guardó escrituras para procesarlas después. Las lecturas no se pueden encolar: el usuario espera la respuesta.',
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
    text: 'CloudFront respondió lecturas desde caché sin tocar tus servidores. Las escrituras siempre llegan al origen.',
  },
  cache_lecturas: {
    title: 'Lecturas desde caché',
    text: 'Una caché (ElastiCache o DAX) u OpenSearch respondió lecturas y alivió la base de datos. Con escrituras no pueden ayudar.',
  },
  bots_cobrados: {
    title: 'Bots que te cobraron',
    text: 'Los bots llegaron hasta tus servidores: consumieron capacidad y los pagaste como tráfico real. AWS WAF los bloquea en la entrada.',
  },
  deuda_en_mano: {
    title: 'Deuda técnica en la mano',
    text: 'Las cartas de deuda distraen al equipo y bajan la Satisfacción. Refactorízalas o desmantélalas en la tienda.',
  },
  az_caida: {
    title: 'Zona de disponibilidad caída',
    text: 'Las EC2, RDS y ElastiCache sin Multi-AZ cayeron con su zona. S3, DynamoDB, Lambda y SQS son regionales y siguieron.',
  },
  region_caida: {
    title: 'Región caída',
    text: 'Toda la región dejó de responder. Solo un plan multirregión con conmutación por error (Route 53) lo evita.',
  },
  region_inmune: {
    title: 'Conmutación por error',
    text: 'Route 53 desvió el tráfico a la región secundaria.',
  },
  bots: {
    title: 'Tráfico de bots',
    text: 'Llegó tráfico automatizado que no paga. Sin AWS WAF, consume capacidad y servicios por uso.',
  },
  s3_zona: {
    title: 'S3 One Zone-IA cayó con su zona',
    text: 'One Zone-IA guarda los datos en una sola zona de disponibilidad: es la más barata, pero si esa zona cae, tus archivos no responden.',
  },
  s3_glacier: {
    title: 'Archivos en Glacier',
    text: 'Glacier es casi gratis para guardar, pero recuperar un archivo tarda de minutos a horas: no sirve para contenido que se lee a diario.',
  },
  rds_sin_creditos: {
    title: 'Créditos de CPU excedentes (RDS db.t)',
    text: 'La base db.t trabajó por encima de su nivel base todo el día. En RDS estas clases funcionan en modo ilimitado: no pierden rendimiento, pero cobran los créditos excedentes. Con carga sostenida, una db.m sale igual o más barata.',
  },
  expuesto: {
    title: 'Servidor expuesto directo a internet',
    text: 'Funciona, pero sin Entrada no hay balanceador que reparta entre varios servidores, ni WAF que frene bots, ni throttling o caché que aguanten un pico. Para un cliente chico puede bastar.',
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
  sin_creditos_cpu: {
    title: 'Créditos de CPU excedentes (EC2 t)',
    text: 'La EC2 t trabajó por encima de su nivel base todo el día. En modo ilimitado (el de AWS por defecto) no pierde rendimiento, pero cobra los créditos excedentes. En modo estándar, en cambio, bajaría a su rendimiento base.',
  },
  cond_cuota: {
    title: 'Cuota de concurrencia',
    text: 'Lambda llegó a su cuota de ejecuciones simultáneas: el resto de solicitudes se limitó.',
  },
  cond_frio: {
    title: 'Arranques en frío',
    text: 'El cliente notó la latencia de los cold starts de Lambda: baja la Satisfacción.',
  },
  cond_particion: {
    title: 'Partición caliente',
    text: 'Demasiadas solicitudes a la misma clave saturaron DynamoDB. Repartir la clave con un sufijo o una caché lo habría evitado.',
  },
  cond_mantenimiento: {
    title: 'Mantenimiento de RDS',
    text: 'La ventana de mantenimiento reinició la base Single-AZ. Con Multi-AZ habría conmutado al standby.',
  },
  cond_conexiones: {
    title: 'Conexiones agotadas',
    text: 'Cada Lambda abrió su propia conexión y RDS se quedó sin conexiones. RDS Proxy las reutiliza.',
  },
  cond_requisito: {
    title: 'Cambio de requisitos',
    text: 'El cliente pidió algo nuevo a mitad del contrato: si tu arquitectura no lo cubre, baja la Satisfacción.',
  },
  cond_fotos: {
    title: 'Avalancha de fotos',
    text: 'El almacenamiento en S3 se disparó. Una regla de ciclo de vida que mueva lo viejo a Glacier abarata.',
  },
  jefe_savings: {
    title: 'Venció tu descuento',
    text: 'Tu servicio más repetido costó el triple. Diversificar también protege la factura.',
  },
  jefe_ceo: {
    title: 'El CEO quería más cajas',
    text: 'Con menos de 6 cartas en el tablero el CEO se enojó: la Satisfacción cayó a la mitad.',
  },
  equipo_pico: {
    title: 'Ingeniero de las 3 a.m.',
    text: 'Día de pico: tu ingeniero nocturno rindió el doble.',
  },
  equipo_tranquilo: {
    title: 'Ingeniero de las 3 a.m. aburrido',
    text: 'Día tranquilo: sin incendios que apagar, rindió a la mitad.',
  },
  equipo_minimalista: {
    title: 'Arquitectura minimalista',
    text: 'Con 4 cartas o menos, menos piezas que operar: Satisfacción ×2,5.',
  },
  equipo_root: {
    title: 'El pasante con acceso root',
    text: 'Un permiso de más terminó en filtración. Con IAM y menor privilegio no habría pasado.',
  },
  jefe_reves: {
    title: 'Mundo al revés',
    text: 'Las lecturas se volvieron escrituras: tus cachés dejaron de ayudar y la base recibió todo.',
  },
  cond_mitigada: {
    title: 'Condición mitigada',
    text: 'Tu arquitectura tenía la contramedida correcta para la condición del cliente.',
  },
}
