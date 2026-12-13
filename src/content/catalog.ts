import { CARD_IDS, CARDS } from './cards.ts'
import { CONFIG_IDS, CONFIG_SLOTS, CONFIGS, effectiveId, usesSlot } from './configs.ts'
import { DOMAINS, INCIDENT_IDS, INCIDENTS } from './incidents.ts'
import { TEAM_IDS } from './team.ts'
import { COMBOS, CONDITIONS, REQUIREMENTS } from './world.ts'
import type {
  CardId,
  ComboId,
  ConditionId,
  ConfigId,
  ExamDomain,
  IncidentId,
  Layer,
  Pillar,
  Requirement,
  TeamId,
} from '../engine/types.ts'

/** Resumen pedagógico de lo que hace cada capa en la simulación diaria. */
export const LAYER_SUMMARY: Record<Layer, string> = {
  borde:
    'Primera línea frente a internet: resuelve DNS, sirve lecturas desde caché en el borde, balancea carga y frena picos antes de tocar tus servidores.',
  computo:
    'El motor que ejecuta la lógica de negocio: instancias fijas o en ráfaga, contenedores, Kubernetes, funciones serverless y APIs de IA.',
  datos:
    'Persistencia, velocidad de consulta y análisis: almacenamiento de objetos, bases SQL y NoSQL, cachés en memoria y motores de búsqueda.',
  integracion:
    'Pegamento para desacoplar arquitecturas: colas que absorben escrituras, buses de eventos, orquestación con reintentos, streaming, correo y red privada.',
  seguridad:
    'Identidad, cifrado, defensa perimetral, observabilidad, despliegue seguro, respaldos y control de costos (FinOps) sobre toda tu cuenta.',
}

export type SpecialtyId =
  | 'borde_entrega'
  | 'borde_trafico'
  | 'computo_instancias'
  | 'computo_contenedores'
  | 'computo_serverless_ia'
  | 'datos_relacional'
  | 'datos_nosql_objetos'
  | 'datos_cache_analitica'
  | 'integ_mensajeria'
  | 'integ_eventos_red'
  | 'seg_identidad_datos'
  | 'seg_perimetro_amenazas'
  | 'seg_observabilidad_ops'
  | 'seg_finops_respaldo'

export interface SpecialtyDef {
  id: SpecialtyId
  layer: Layer
  name: string
  role: string
  cards: readonly CardId[]
}

/** 14 carriles de especialidad funcional que organizan los 42 servicios comprables del juego. */
export const SPECIALTIES: readonly SpecialtyDef[] = [
  {
    id: 'borde_entrega',
    layer: 'borde',
    name: 'Entrega Global y DNS',
    role: 'Acerca el contenido al usuario con caché mundial y dirige el tráfico entre regiones.',
    cards: ['cloudfront', 'route53'],
  },
  {
    id: 'borde_trafico',
    layer: 'borde',
    name: 'Puertas de API y Balanceo',
    role: 'Reparte solicitudes entre instancias o protege el origen con limitación de tasa (throttling).',
    cards: ['alb', 'apigateway'],
  },
  {
    id: 'computo_instancias',
    layer: 'computo',
    name: 'Servidores Virtuales (Familias EC2)',
    role: 'Capacidad dedicada configurable por familia (m, t, c, r, i, g), Auto Scaling, Spot o Multi-AZ.',
    cards: ['ec2'],
  },
  {
    id: 'computo_contenedores',
    layer: 'computo',
    name: 'Contenedores y Kubernetes',
    role: 'Empaqueta aplicaciones que escalan detrás de un ALB y reparten tareas entre zonas.',
    cards: ['fargate', 'eks'],
  },
  {
    id: 'computo_serverless_ia',
    layer: 'computo',
    name: 'Serverless e IA Generativa',
    role: 'Ejecución por evento e inferencia de modelos de IA pagando estrictamente por uso.',
    cards: ['lambda', 'bedrock'],
  },
  {
    id: 'datos_relacional',
    layer: 'datos',
    name: 'Bases Relacionales (SQL)',
    role: 'Transacciones estructuradas con soporte para réplicas, cifrado, proxy de conexiones y alta disponibilidad.',
    cards: ['rds', 'aurora'],
  },
  {
    id: 'datos_nosql_objetos',
    layer: 'datos',
    name: 'NoSQL y Almacenamiento de Objetos',
    role: 'Archivos estáticos con 11 nueves de durabilidad y tablas clave-valor elásticas a gran escala.',
    cards: ['s3', 'dynamodb'],
  },
  {
    id: 'datos_cache_analitica',
    layer: 'datos',
    name: 'Caché, Búsqueda y Analítica',
    role: 'Descarga lecturas repetidas de la base principal o consulta datos históricos bajo demanda.',
    cards: ['elasticache', 'opensearch', 'athena'],
  },
  {
    id: 'integ_mensajeria',
    layer: 'integracion',
    name: 'Colas, Pub/Sub y Correo',
    role: 'Amortigua picos de escritura en colas, distribuye notificaciones en abanico y envía correos transaccionales.',
    cards: ['sqs', 'sns', 'ses'],
  },
  {
    id: 'integ_eventos_red',
    layer: 'integracion',
    name: 'Eventos, Flujos, Streaming y Red VPC',
    role: 'Coordina microservicios con reintentos, procesa flujos en tiempo real y evita cargos de NAT Gateway.',
    cards: ['eventbridge', 'stepfunctions', 'kinesis', 'vpc_endpoint'],
  },
  {
    id: 'seg_identidad_datos',
    layer: 'seguridad',
    name: 'Identidad, Cifrado y Secretos',
    role: 'Gobierna permisos, autentica usuarios finales, cifra datos en reposo y rota credenciales.',
    cards: ['iam', 'cognito', 'kms', 'secretsmanager', 'macie'],
  },
  {
    id: 'seg_perimetro_amenazas',
    layer: 'seguridad',
    name: 'Defensa Perimetral y Amenazas',
    role: 'Filtra bots y DDoS en la entrada, detecta intrusiones, escanea CVEs y audita posturas de riesgo.',
    cards: ['waf', 'shield', 'guardduty', 'inspector', 'securityhub'],
  },
  {
    id: 'seg_observabilidad_ops',
    layer: 'seguridad',
    name: 'Observabilidad, Gobierno y Despliegue',
    role: 'Anticipa incidentes con métricas, registra quién hizo qué, controla cambios y automatiza rollbacks.',
    cards: ['cloudwatch', 'cloudtrail', 'awsconfig', 'codedeploy', 'ssm'],
  },
  {
    id: 'seg_finops_respaldo',
    layer: 'seguridad',
    name: 'FinOps, Optimización y Respaldo',
    role: 'Proyecta gastos, ajusta capacidad ociosa y centraliza copias de seguridad contra desastres.',
    cards: ['budgets', 'trustedadvisor', 'compute_optimizer', 'backup'],
  },
]

/** Encuentra la especialidad de un servicio (con respaldo por capa si se agregara uno nuevo). */
export function specialtyOfCard(cardId: CardId): SpecialtyDef {
  const found = SPECIALTIES.find((s) => s.cards.includes(cardId))
  if (found) return found
  const layer = CARDS[cardId].layer
  return SPECIALTIES.find((s) => s.layer === layer) ?? SPECIALTIES[0]!
}

/** Carriles de especialidad para los 10 integrantes del Equipo. */
export interface TeamGroupDef {
  id: string
  name: string
  role: string
  members: readonly TeamId[]
}

export const TEAM_GROUPS: readonly TeamGroupDef[] = [
  {
    id: 'equipo_escala',
    name: 'Multiplicadores y Ritmo de Guardia',
    role: 'Disparan la Satisfacción global a cambio de tarifas fijas, riesgo en días calmos o dependencia clave.',
    members: ['ingeniero_3am', 'no_documenta', 'consultor'],
  },
  {
    id: 'equipo_arquitectura',
    name: 'Arquitectura del Tablero y FinOps',
    role: 'Premian diseños minimalistas, despliegues masivos de microservicios, cartas comunes o ahorro por uso.',
    members: ['minimalista', 'microservicios', 'becaria', 'finops'],
  },
  {
    id: 'equipo_seguridad',
    name: 'Seguridad, Permisos y Resiliencia',
    role: 'Amplían tu mano con riesgo de permisos, amortiguan brechas o escalan permanentemente tras cada defensa.',
    members: ['pasante_root', 'paranoica', 'cuy_produccion'],
  },
]

export function groupOfTeam(teamId: TeamId): TeamGroupDef {
  return TEAM_GROUPS.find((g) => g.members.includes(teamId)) ?? TEAM_GROUPS[0]!
}

/** Información detallada de las 3 cartas de Deuda Técnica. */
export interface DebtGuideDef {
  id: CardId
  specialty: string
  cause: string
  penalty: string
  cleanup: string
  prevention: string
}

export const DEBT_GUIDES: readonly DebtGuideDef[] = [
  {
    id: 'deuda_hotfix',
    specialty: 'Deuda de Fiabilidad · Parche de Emergencia',
    cause: 'Entra al mazo al cerrar un contrato donde sufriste al menos un Colapso (503) por sobrecarga.',
    penalty: 'Resta −0,15 de Satisfacción cada día mientras permanezca en tu mano. No se puede desplegar.',
    cleanup: 'Refactorízala desde la mano ($25 × acto + 1 cupo de despliegue) o desmantélala en la tienda ($50 × acto).',
    prevention: 'Protege tu cómputo con throttling (API Gateway), colas (SQS) o elasticidad (Lambda / Auto Scaling).',
  },
  {
    id: 'deuda_cve',
    specialty: 'Deuda de Seguridad · Vulnerabilidad Activa',
    cause:
      'Entra al mazo si operas cómputo sin IAM al cerrar el contrato, o si te golpean los eventos «Robo de credenciales por SSRF» o «Puerto 22 abierto al mundo».',
    penalty: 'Resta −0,30 de Satisfacción cada día mientras esté en tu mano.',
    cleanup:
      'Tener «Inspector» en el tablero elimina gratis 1 copia al cerrar el contrato; también puedes refactorizarla o desmantelarla.',
    prevention: 'Despliega siempre IAM, activa IMDSv2 en tus EC2 y usa Systems Manager o AWS Config.',
  },
  {
    id: 'deuda_fatiga',
    specialty: 'Deuda Operativa · Ceguera en Producción',
    cause: 'Entra al mazo al cerrar un contrato con 2 o más funciones Lambda desplegadas sin CloudWatch.',
    penalty: 'Resta −0,15 de Satisfacción cada día mientras esté en tu mano.',
    cleanup: 'Refactorízala desde la mano o desmantélala en la tienda.',
    prevention: 'Acompaña toda arquitectura serverless distribuida con observabilidad en CloudWatch.',
  },
]

export const DEBT_CARD_IDS: readonly CardId[] = DEBT_GUIDES.map((d) => d.id)

/** Cartas participantes en cada combo para permitir saltos clicables en el visor. */
const COMBO_PARTICIPANTS: Record<ComboId, readonly CardId[]> = {
  serverless: ['apigateway', 'lambda', 'dynamodb'],
  estatico: ['cloudfront', 's3'],
  tres_capas: ['alb', 'ec2', 'rds', 'aurora'],
  contenedores: ['alb', 'fargate', 'eks'],
  desacoplado: ['sqs', 'ec2', 'lambda', 'fargate', 'eks'],
  fanout: ['sns', 'sqs'],
  orquestacion: ['stepfunctions', 'lambda'],
  perimetro: ['cloudfront', 'waf'],
  observabilidad: ['cloudwatch', 'cloudtrail'],
  cumplimiento: ['iam', 'kms', 'cloudtrail'],
}

export interface ComboRelation {
  comboId: ComboId
  name: string
  formula: string
  concept: string
  partners: CardId[]
}

export interface RequirementRelation {
  req: Requirement
  name: string
  note?: string
}

export interface IncidentRelation {
  id: IncidentId
  name: string
  domain: ExamDomain
  domainName: string
  role: 'defensa' | 'detector'
  viaConfig?: ConfigId
  ficcion: boolean
}

export interface ConditionRelation {
  id: ConditionId
  name: string
  viaConfig?: ConfigId
}

export interface CardRelations {
  specialty: SpecialtyDef
  configs: ConfigId[]
  combos: ComboRelation[]
  requirements: RequirementRelation[]
  incidents: IncidentRelation[]
  conditions: ConditionRelation[]
}

/** Mapa declarativo de qué cartas/configuraciones defienden cada evento sorpresa. */
const INCIDENT_DEFENDERS: Record<IncidentId, readonly { card: CardId; cfg?: ConfigId }[]> = {
  drop_table: [
    { card: 'rds', cfg: 'pitr' },
    { card: 'dynamodb', cfg: 'pitr' },
    { card: 'aurora', cfg: 'pitr' },
    { card: 'backup' },
  ],
  script_limpieza: [
    { card: 'rds', cfg: 'proteccion_borrado' },
    { card: 'dynamodb', cfg: 'proteccion_borrado' },
    { card: 'aurora', cfg: 'proteccion_borrado' },
    { card: 'backup' },
  ],
  ransomware: [
    { card: 's3', cfg: 'object_lock' },
    { card: 's3', cfg: 'versionado' },
    { card: 'backup' },
  ],
  bucket_expuesto: [{ card: 's3', cfg: 'bloqueo_publico' }, { card: 'cloudfront', cfg: 'oac' }, { card: 'macie' }],
  caida_az: [
    { card: 'ec2', cfg: 'multi_az' },
    { card: 'rds', cfg: 'multi_az' },
    { card: 'elasticache', cfg: 'multi_az' },
    { card: 'aurora' },
    { card: 'fargate' },
    { card: 'eks' },
    { card: 'lambda' },
    { card: 'dynamodb' },
    { card: 's3' },
    { card: 'sqs' },
  ],
  bucle_lambda: [{ card: 'lambda', cfg: 'conc_reservada' }],
  mensaje_veneno: [
    { card: 'sqs', cfg: 'dlq' },
    { card: 'lambda', cfg: 'dlq' },
  ],
  cobro_duplicado: [{ card: 'sqs', cfg: 'fifo' }],
  despliegue_roto: [{ card: 'alb', cfg: 'health_checks' }, { card: 'codedeploy' }],
  llave_github: [{ card: 'iam', cfg: 'roles' }, { card: 'guardduty' }],
  ssrf: [{ card: 'ec2', cfg: 'imdsv2' }],
  secreto_filtrado: [{ card: 'secretsmanager' }],
  phishing: [{ card: 'iam', cfg: 'mfa' }],
  puerto_22: [{ card: 'ssm' }, { card: 'awsconfig' }],
  factura_nat: [{ card: 'vpc_endpoint' }],
  spot_recuperado: [{ card: 'ec2', cfg: 'auto_scaling' }],
  ola_bots: [{ card: 'waf' }, { card: 'shield' }],
  ddos: [{ card: 'waf' }, { card: 'shield' }],
  error_cache: [{ card: 'cloudfront', cfg: 'invalidacion' }],
  aws_cierra_ec2: [{ card: 'lambda' }, { card: 'fargate' }, { card: 'eks' }],
  interplanetario: [
    { card: 'lambda' },
    { card: 'ec2', cfg: 'auto_scaling' },
    { card: 'fargate' },
    { card: 'eks' },
    { card: 'sqs' },
    { card: 'cloudfront' },
  ],
  mundial: [{ card: 'lambda' }, { card: 'dynamodb' }, { card: 's3' }, { card: 'apigateway' }],
  sandbox_ses: [{ card: 'ses', cfg: 'acceso_produccion' }],
  cuota_tokens: [{ card: 'bedrock', cfg: 'throughput' }],
}

const CONDITION_DEFENDERS: Record<ConditionId, readonly { card: CardId; cfg?: ConfigId }[]> = {
  cuota_concurrencia: [{ card: 'sqs' }, { card: 'fargate' }, { card: 'eks' }, { card: 'ec2' }],
  arranques_frio: [{ card: 'lambda', cfg: 'conc_aprovisionada' }, { card: 'fargate' }, { card: 'eks' }, { card: 'ec2' }],
  particion_caliente: [
    { card: 'dynamodb', cfg: 'sharding' },
    { card: 'dynamodb', cfg: 'dax' },
    { card: 'elasticache' },
    { card: 'rds' },
  ],
  mantenimiento_rds: [{ card: 'rds', cfg: 'multi_az' }, { card: 'aurora' }, { card: 'dynamodb' }],
  conexiones_agotadas: [
    { card: 'rds', cfg: 'proxy' },
    { card: 'aurora', cfg: 'proxy' },
  ],
  cambio_requisitos: [],
  avalancha_fotos: [{ card: 's3', cfg: 'ciclo_glacier' }],
  filtracion_datos: [
    { card: 'macie' },
    { card: 'kms' },
    { card: 'iam' },
    { card: 'rds', cfg: 'cifrado' },
    { card: 'aurora', cfg: 'cifrado' },
  ],
}

const CARD_REQUIREMENTS: Partial<Record<CardId, readonly { req: Requirement; note?: string }[]>> = {
  s3: [
    { req: 'archivos' },
    { req: 'analitica', note: 'junto con Athena' },
  ],
  rds: [
    { req: 'relacional' },
    { req: 'alta_disponibilidad', note: 'con Multi-AZ' },
  ],
  aurora: [{ req: 'relacional' }, { req: 'alta_disponibilidad', note: 'incluida en 3 AZ' }],
  cloudfront: [{ req: 'global' }],
  cognito: [{ req: 'usuarios' }],
  sqs: [{ req: 'asincrono' }],
  eventbridge: [{ req: 'asincrono' }],
  kinesis: [{ req: 'tiempo_real' }],
  athena: [{ req: 'analitica', note: 'junto con S3' }],
  ec2: [
    { req: 'analitica', note: 'con Tipo i' },
    { req: 'ia', note: 'con Tipo g (GPU)' },
    { req: 'alta_disponibilidad', note: 'con Multi-AZ' },
  ],
  elasticache: [{ req: 'alta_disponibilidad', note: 'con Multi-AZ' }],
  bedrock: [{ req: 'ia' }],
  opensearch: [{ req: 'busqueda' }],
  ses: [{ req: 'correos' }],
  kms: [{ req: 'cumplimiento', note: 'junto con CloudTrail' }],
  cloudtrail: [{ req: 'cumplimiento', note: 'junto con KMS' }],
}

/** Calcula todas las relaciones pedagógicas y de juego de una carta de servicio. */
export function getCardRelations(cardId: CardId): CardRelations {
  const specialty = specialtyOfCard(cardId)
  const configs = CONFIG_IDS.filter((cfgId) => CONFIGS[cfgId].cards.includes(cardId))

  const combos: ComboRelation[] = (Object.keys(COMBOS) as ComboId[])
    .filter((comboId) => COMBO_PARTICIPANTS[comboId].includes(cardId))
    .map((comboId) => ({
      comboId,
      name: COMBOS[comboId].name,
      formula: COMBOS[comboId].cards,
      concept: COMBOS[comboId].concept,
      partners: COMBO_PARTICIPANTS[comboId].filter((p) => p !== cardId && CARD_IDS.includes(p)),
    }))

  const requirements: RequirementRelation[] = (CARD_REQUIREMENTS[cardId] ?? []).map((r) => ({
    req: r.req,
    name: REQUIREMENTS[r.req].name,
    ...(r.note ? { note: r.note } : {}),
  }))

  const incidents: IncidentRelation[] = []
  for (const incId of INCIDENT_IDS) {
    const def = INCIDENTS[incId]
    const match = INCIDENT_DEFENDERS[incId].find((d) => d.card === cardId)
    if (match) {
      incidents.push({
        id: incId,
        name: def.name,
        domain: def.domain,
        domainName: DOMAINS[def.domain],
        role: 'defensa',
        ...(match.cfg ? { viaConfig: match.cfg } : {}),
        ficcion: def.ficcion,
      })
    } else if (def.detector === cardId) {
      incidents.push({
        id: incId,
        name: def.name,
        domain: def.domain,
        domainName: DOMAINS[def.domain],
        role: 'detector',
        ficcion: def.ficcion,
      })
    }
  }

  const conditions: ConditionRelation[] = []
  for (const condId of Object.keys(CONDITIONS) as ConditionId[]) {
    const match = CONDITION_DEFENDERS[condId].find((d) => d.card === cardId)
    if (match) {
      conditions.push({
        id: condId,
        name: CONDITIONS[condId].name,
        ...(match.cfg ? { viaConfig: match.cfg } : {}),
      })
    }
  }

  return { specialty, configs, combos, requirements, incidents, conditions }
}

/** Pilares de Well-Architected cubiertos por una carta junto con sus configuraciones activas en la mesa. */
export function activePillarsOf(cardId: CardId, cfg: readonly ConfigId[]): Pillar[] {
  const effective = effectiveId(cardId, cfg)
  const set = new Set<Pillar>()
  const basePillar = CARDS[effective].pillar
  if (basePillar) set.add(basePillar)
  for (const c of cfg) {
    const p = CONFIGS[c].pillar
    if (p) set.add(p)
  }
  return [...set]
}

/**
 * Alterna una configuración en la Mesa de Configuración en Vivo del catálogo (máximo 2 ranuras).
 * - Cambia de familia (`group: 'tipo'`) en un solo clic.
 * - Si una configuración exige otra (`requires`, p. ej. Object Lock -> Versionado), equipa ambas.
 * - Si las 2 ranuras están ocupadas, rota la más antigua para que probar combinaciones sea fluido.
 */
export function toggleSandboxConfig(
  cardId: CardId,
  current: readonly ConfigId[],
  target: ConfigId,
): ConfigId[] {
  const def = CONFIGS[target]
  if (!def.cards.includes(cardId)) return [...current]

  // Desactivar si ya estaba puesta (y quitar dependientes que la requieran).
  if (current.includes(target)) {
    return current.filter((c) => c !== target && CONFIGS[c].requires !== target)
  }

  // Si requiere otra configuración, ocupan juntas las 2 ranuras (se conservan tipo e interruptores).
  if (def.requires) {
    return [...current.filter((c) => !usesSlot(c)), def.requires, target]
  }

  let next = [...current]
  if (def.group) {
    next = next.filter((c) => CONFIGS[c].group !== def.group)
  }

  // Tipos de instancia e interruptores (Spot, Multi-AZ) se eligen en el tablero y no ocupan ranura.
  const slotted = next.filter(usesSlot)
  if (usesSlot(target) && slotted.length >= CONFIG_SLOTS) {
    // Si había un par con dependencia (p. ej. versionado + object_lock), liberamos ambas para no dejar huérfanas.
    const hasDependent = slotted.some((c) => CONFIGS[c].requires !== undefined)
    const keep = hasDependent ? [] : slotted.slice(slotted.length - (CONFIG_SLOTS - 1))
    next = next.filter((c) => !usesSlot(c) || keep.includes(c))
  }

  next.push(target)
  return next
}

/** Texto indexado para búsqueda rápida en el catálogo de servicios. */
export function matchesServiceQuery(cardId: CardId, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return true
  const def = CARDS[cardId]
  const rel = getCardRelations(cardId)
  const haystack = [
    def.name,
    def.effect,
    def.concept,
    def.capacityText,
    rel.specialty.name,
    rel.specialty.role,
    ...rel.configs.map((c) => `${CONFIGS[c].name} ${CONFIGS[c].short} ${CONFIGS[c].effect}`),
    ...rel.combos.map((c) => `${c.name} ${c.formula}`),
    ...rel.requirements.map((r) => r.name),
    ...rel.incidents.filter((i) => i.role === 'defensa').map((i) => i.name),
  ]
    .join(' ')
    .toLowerCase()
  return haystack.includes(q)
}

export { CARD_IDS, TEAM_IDS }
