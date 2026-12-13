import type { CardId, ConfigId, Pillar, Rarity } from '../engine/types.ts'

/** Ranuras de configuración por carta. */
export const CONFIG_SLOTS = 2

export interface ConfigDef {
  id: ConfigId
  name: string
  /** Etiqueta corta para el chip de la carta. */
  short: string
  /** Servicios a los que se puede aplicar. */
  cards: CardId[]
  /** Costo fijo por día ($) mientras la carta está desplegada. */
  fixed: number
  rarity: Exclude<Rarity, 'inicial'>
  pillar: Pillar | null
  /**
   * Tipo de instancia: no ocupa ranura. Comprarlo lo desbloquea para todas las EC2 y cada una
   * elige su tipo al colocarla (en AWS se cambia deteniendo e iniciando la instancia).
   */
  group?: 'tipo'
  /** Interruptor: se desbloquea para todas las cartas compatibles y cada una lo activa al colocarla. */
  toggle?: true
  /** Clase de un servicio (tipo de instancia, clase de almacenamiento, modo de capacidad…). */
  classOf?: CardId
  /** Nombre corto de la clase: «t», «Glacier», «db.r», «arm64»… */
  label?: string
  /** Para qué sirve, en dos o tres palabras. */
  role?: string
  /** Capacidad y costo que muestra la lista de clases. */
  capacityText?: string
  costText?: string
  /** Lo especial de la clase, en una línea. */
  summary?: string
  /** Reemplaza el costo fijo diario de la carta (db.t cuesta $7 en vez de $15). */
  fixedOverride?: number
  /** Ilustración propia de la clase (si no, la de la carta). */
  art?: string
  /** Necesita otra configuración ya puesta en la misma carta. */
  requires?: ConfigId
  /** Solo se elige al crear el recurso: llega con cartas nuevas de la tienda, no se aplica después. */
  onlyNew?: boolean
  effect: string
  /** Dato real (a veces de nicho) que explica la revisión. */
  niche: string
}

const EC2: CardId[] = ['ec2']

export const CONFIGS: Record<ConfigId, ConfigDef> = {
  tipo_t: {
    id: 'tipo_t',
    name: 'Tipo t (económica)',
    short: 't',
    cards: EC2,
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 'ec2',
    label: 't',
    role: 'económica',
    capacityText: '100k',
    costText: '$8/día (+$9 sobre 60k)',
    summary: 'Barata con poca carga; si un día atiende más de 60k paga créditos de CPU excedentes (+$9).',
    effect: '$8/día. Si un día atiende más de 60k, paga créditos de CPU excedentes (+$9 ese día).',
    niche: 'Las instancias T son de rendimiento ampliable. T3 y T4g arrancan en modo ilimitado: si el uso promedio de CPU supera su base, cobran créditos excedentes; en modo estándar, en cambio, bajan a su rendimiento base.',
  },
  tipo_c: {
    id: 'tipo_c',
    name: 'Tipo c (cómputo)',
    short: 'c',
    cards: EC2,
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'ec2',
    label: 'c',
    role: 'cómputo',
    capacityText: '200k',
    costText: '$34/día',
    summary: 'El doble de capacidad que m.',
    effect: 'Desbloquea el tipo c para todas tus EC2: 200k por $34/día. Lo eliges al colocar la EC2.',
    niche: 'Las instancias C dan más CPU por dólar para cargas intensivas de cómputo.',
  },
  tipo_r: {
    id: 'tipo_r',
    name: 'Tipo r (memoria)',
    short: 'r',
    cards: EC2,
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'ec2',
    label: 'r',
    role: 'memoria',
    capacityText: '120k',
    costText: '$28/día',
    summary: 'Mucha memoria: tu capa de Datos atiende ×1,5.',
    effect: 'Desbloquea el tipo r para todas tus EC2: la capa de Datos atiende ×1,5. Lo eliges al colocar la EC2.',
    niche: 'Las instancias R tienen mucha RAM para bases de datos y cachés en memoria.',
  },
  tipo_i: {
    id: 'tipo_i',
    name: 'Tipo i (almacenamiento)',
    short: 'i',
    cards: EC2,
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'ec2',
    label: 'i',
    role: 'almacenamiento',
    capacityText: '100k',
    costText: '$30/día',
    summary: 'Disco local rápido: cumple «analítica» sin Athena.',
    effect: 'Desbloquea el tipo i para todas tus EC2: cumple «analítica» sin Athena. Lo eliges al colocar la EC2.',
    niche: 'Las instancias I traen discos NVMe locales muy rápidos.',
  },
  tipo_g: {
    id: 'tipo_g',
    name: 'Tipo g (GPU)',
    short: 'g',
    cards: EC2,
    fixed: 0,
    rarity: 'rara',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'ec2',
    label: 'g',
    role: 'GPU',
    capacityText: '60k',
    costText: '$60/día',
    summary: 'GPU: poca capacidad, pero cumple «IA».',
    effect: 'Desbloquea el tipo g para todas tus EC2: GPU cara y con poca capacidad que cumple «IA». Lo eliges al colocar la EC2.',
    niche: 'Las instancias G llevan GPU para inferencia de modelos de IA, gráficos y video.',
  },
  s3_it: {
    id: 's3_it',
    name: 'S3 Intelligent-Tiering',
    short: 'IT',
    cards: ['s3'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 's3',
    label: 'Intelligent-Tiering',
    role: 'uso cambiante',
    capacityText: '',
    costText: '$1/día · guardar ×0,6',
    summary: 'Mueve solo cada archivo al nivel más barato según su uso.',
    fixedOverride: 1,
    effect: 'Disponible desde el inicio: guardar cuesta un 40 % menos, más $1/día de monitoreo.',
    niche: 'Mueve cada objeto entre niveles de acceso según cuánto se usa, sin cargo por recuperarlo; cobra una pequeña tarifa de monitoreo por objeto.',
  },
  s3_ia: {
    id: 's3_ia',
    name: 'S3 Standard-IA',
    short: 'IA',
    cards: ['s3'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 's3',
    label: 'Standard-IA',
    role: 'acceso poco frecuente',
    capacityText: '',
    costText: 'guardar ×0,4 · leer ×2,5',
    summary: 'Guardar es barato, pero cada lectura cuesta más: para archivos que casi no se leen.',
    effect: 'Desbloquea Standard-IA para tus S3: guardar cuesta ×0,4 y leer ×2,5. La eliges al colocar la carta.',
    niche: 'Standard-IA cobra menos por GB guardado, pero cobra cada GB recuperado y un mínimo de 30 días de almacenamiento.',
  },
  s3_onezone: {
    id: 's3_onezone',
    name: 'S3 One Zone-IA',
    short: '1Z',
    cards: ['s3'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 's3',
    label: 'One Zone-IA',
    role: 'barata, una zona',
    capacityText: '',
    costText: 'guardar ×0,3 · leer ×2',
    summary: 'La más barata de acceso poco frecuente, pero vive en una sola zona: si cae, S3 deja de responder.',
    effect: 'Desbloquea One Zone-IA para tus S3: más barata que Standard-IA, pero cae con su zona de disponibilidad.',
    niche: 'One Zone-IA guarda los datos en una sola zona de disponibilidad: si esa zona se pierde, los datos también.',
  },
  s3_glacier: {
    id: 's3_glacier',
    name: 'S3 Glacier Flexible Retrieval',
    short: 'Glacier',
    cards: ['s3'],
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'sostenibilidad',
    group: 'tipo',
    classOf: 's3',
    label: 'Glacier',
    role: 'archivo',
    capacityText: '',
    costText: 'guardar ×0,1 · leer lento',
    summary: 'Casi gratis para guardar, pero recuperar tarda horas: solo para archivo histórico.',
    art: 'carta-glacier',
    effect: 'Desbloquea Glacier para tus S3: guardar cuesta ×0,1, pero las lecturas son lentas (un sitio estático sirve solo 20k al día; una app pierde 0,3 de Satisfacción).',
    niche: 'Glacier Flexible Retrieval tarda de minutos a horas en devolver un archivo y cobra un mínimo de 90 días guardado. Para acceso inmediato existe Glacier Instant Retrieval.',
  },
  rds_t: {
    id: 'rds_t',
    name: 'RDS db.t',
    short: 'db.t',
    cards: ['rds'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 'rds',
    label: 'db.t',
    role: 'económica',
    capacityText: '120k',
    costText: '$7/día (+$8 sobre 60k)',
    summary: 'Barata con poca carga; si un día atiende más de 60k paga créditos de CPU excedentes (+$8).',
    fixedOverride: 7,
    effect: 'Disponible desde el inicio: $7/día en lugar de $15, pero si un día atiende más de 60k paga créditos de CPU excedentes (+$8).',
    niche: 'En RDS, las clases db.t3 y db.t4g funcionan en modo ilimitado: si el uso promedio de CPU en 24 horas supera la base, se cobran los créditos excedentes.',
  },
  rds_r: {
    id: 'rds_r',
    name: 'RDS db.r',
    short: 'db.r',
    cards: ['rds'],
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'rds',
    label: 'db.r',
    role: 'memoria',
    capacityText: '220k',
    costText: '$28/día',
    summary: 'Mucha memoria: casi el doble de consultas que db.m.',
    fixedOverride: 28,
    effect: 'Desbloquea db.r para tus RDS: 220k de capacidad por $28/día. La eliges al colocar la carta.',
    niche: 'Las clases db.r tienen más memoria: más datos quedan en caché y las consultas responden más rápido.',
  },
  ddb_aprov: {
    id: 'ddb_aprov',
    name: 'DynamoDB aprovisionada',
    short: 'Aprov.',
    cards: ['dynamodb'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    group: 'tipo',
    classOf: 'dynamodb',
    label: 'Aprovisionada',
    role: 'capacidad reservada',
    capacityText: '200k',
    costText: 'por solicitud ×0,6',
    summary: 'Más barata con tráfico predecible, pero con tope fijo: un pico la satura.',
    effect: 'Disponible desde el inicio: cada solicitud cuesta un 40 % menos, pero la capacidad queda fija en 200k.',
    niche: 'En modo aprovisionado reservas unidades de lectura y escritura por segundo: es más barato con tráfico estable, pero si te pasas, DynamoDB limita las solicitudes.',
  },
  lambda_arm: {
    id: 'lambda_arm',
    name: 'Lambda arm64',
    short: 'arm64',
    cards: ['lambda'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'sostenibilidad',
    group: 'tipo',
    classOf: 'lambda',
    label: 'arm64',
    role: 'Graviton',
    capacityText: 'hasta 300k',
    costText: 'por solicitud ×0,8',
    summary: 'Procesadores Graviton: la misma capacidad por un 20 % menos.',
    effect: 'Desbloquea arm64 para tus Lambda: cada solicitud cuesta un 20 % menos. La eliges al colocar la carta.',
    niche: 'Lambda puede correr sobre Graviton (arm64), con mejor relación precio-rendimiento; el código y sus librerías deben ser compatibles con ARM.',
  },
  aurora_sv2: {
    id: 'aurora_sv2',
    name: 'Aurora Serverless v2',
    short: 'Serverless',
    cards: ['aurora'],
    fixed: 0,
    rarity: 'rara',
    pillar: 'rendimiento',
    group: 'tipo',
    classOf: 'aurora',
    label: 'Serverless v2',
    role: 'elástica',
    capacityText: 'hasta 400k',
    costText: '$8/día + uso',
    summary: 'Relacional y elástica: escala con la demanda y cobra por uso.',
    fixedOverride: 8,
    effect: 'Desbloquea Serverless v2 para tus Aurora: escala hasta 400k y cobra $8/día más $0,08 por cada mil consultas.',
    niche: 'Aurora Serverless v2 ajusta su capacidad en ACU según la carga y factura por segundo de uso.',
  },
  multi_az: {
    id: 'multi_az',
    name: 'Multi-AZ',
    short: 'Multi-AZ',
    cards: ['ec2', 'rds', 'elasticache'],
    fixed: 6,
    toggle: true,
    rarity: 'poco_comun',
    pillar: 'fiabilidad',
    effect: 'Desbloquea Multi-AZ para tus EC2, RDS y ElastiCache: lo activas al colocar cada carta ($6/día cada una). Sobrevive a la caída de una zona y al mantenimiento de RDS; cumple «alta disponibilidad».',
    niche:
      'En RDS es un standby síncrono en otra AZ con failover automático. En la modalidad clásica de una instancia, el standby no atiende lecturas: para eso está la réplica.',
  },
  auto_scaling: {
    id: 'auto_scaling',
    name: 'Auto Scaling',
    short: 'Escala',
    cards: EC2,
    fixed: 0,
    rarity: 'comun',
    pillar: 'rendimiento',
    effect: 'Con ALB, la EC2 escala hasta ×3 pagando $0,20 por mil extra. Reemplaza instancias Spot recuperadas.',
    niche: 'Agrega o quita instancias según la demanda. Las instancias nuevas tardan minutos en arrancar.',
  },
  spot: {
    id: 'spot',
    name: 'Instancia Spot',
    short: 'Spot',
    cards: EC2,
    fixed: 0,
    toggle: true,
    rarity: 'comun',
    pillar: 'costos',
    effect: 'Desbloquea Spot para tus EC2: lo activas al colocar cada una. Cuesta −70 %, pero AWS puede recuperarla (evento sorpresa).',
    niche: 'Spot usa capacidad sobrante con gran descuento. AWS la recupera con 2 minutos de aviso.',
  },
  imdsv2: {
    id: 'imdsv2',
    name: 'IMDSv2',
    short: 'IMDSv2',
    cards: EC2,
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'Anula «Robo de credenciales por SSRF».',
    niche:
      'La versión 2 del servicio de metadatos exige un token de sesión: frena los ataques SSRF que roban las credenciales del rol de la instancia.',
  },
  pitr: {
    id: 'pitr',
    name: 'Backup con PITR',
    short: 'PITR',
    cards: ['rds', 'dynamodb', 'aurora'],
    fixed: 1,
    rarity: 'comun',
    pillar: 'fiabilidad',
    effect: 'Ante «DROP TABLE» la base se recupera en medio día en lugar de perderlo todo.',
    niche:
      'La restauración a un punto en el tiempo vuelve a cualquier segundo dentro de la retención (hasta 35 días). En RDS se restaura en una instancia nueva: hay que apuntar la app al nuevo endpoint.',
  },
  replica: {
    id: 'replica',
    name: 'Réplica de lectura',
    short: 'Réplica',
    cards: ['rds'],
    fixed: 8,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    effect: 'RDS +100k de capacidad.',
    niche: 'La replicación es asíncrona: una réplica puede devolver datos con unos segundos de atraso.',
  },
  cifrado: {
    id: 'cifrado',
    name: 'Cifrado con KMS',
    short: 'Cifrada',
    cards: ['rds', 'aurora'],
    fixed: 1,
    rarity: 'poco_comun',
    pillar: 'seguridad',
    onlyNew: true,
    effect: 'Protege de «Filtración de datos» y cuenta en la Auditoría. Solo llega con bases nuevas.',
    niche:
      'El cifrado de RDS se elige al crear la base. Para cifrar una que ya existe hay que copiar un snapshot cifrado y restaurarlo.',
  },
  proteccion_borrado: {
    id: 'proteccion_borrado',
    name: 'Protección contra borrado',
    short: 'Anti-borrado',
    cards: ['rds', 'dynamodb', 'aurora'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Script de limpieza borró la base».',
    niche: 'Con la protección activa, la API rechaza borrar la base hasta que alguien la desactive a propósito.',
  },
  proxy: {
    id: 'proxy',
    name: 'RDS Proxy',
    short: 'Proxy',
    cards: ['rds', 'aurora'],
    fixed: 3,
    rarity: 'poco_comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Conexiones agotadas» y da +0,2 Satisfacción con Lambda.',
    niche: 'Reúne y reutiliza conexiones: miles de Lambdas comparten pocas conexiones a la base.',
  },
  dax: {
    id: 'dax',
    name: 'DAX',
    short: 'DAX',
    cards: ['dynamodb'],
    fixed: 8,
    rarity: 'rara',
    pillar: 'rendimiento',
    effect: 'Caché en memoria: absorbe el 60 % de las lecturas antes de DynamoDB.',
    niche:
      'DAX responde en microsegundos, pero solo guarda en caché las lecturas eventualmente consistentes. Las fuertemente consistentes van directo a la tabla.',
  },
  tablas_globales: {
    id: 'tablas_globales',
    name: 'Tablas globales',
    short: 'Global',
    cards: ['dynamodb'],
    fixed: 4,
    rarity: 'rara',
    pillar: 'fiabilidad',
    effect: 'Con Route 53: inmune a «Región caída».',
    niche: 'Réplicas activo-activo de la tabla en varias regiones.',
  },
  sharding: {
    id: 'sharding',
    name: 'Claves con sufijo',
    short: 'Sharding',
    cards: ['dynamodb'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'rendimiento',
    effect: 'Anula «Partición caliente».',
    niche: 'Una sola clave muy usada se limita aunque la tabla tenga capacidad de sobra: un sufijo reparte la carga.',
  },
  versionado: {
    id: 'versionado',
    name: 'Versionado',
    short: 'Versiones',
    cards: ['s3'],
    fixed: 1,
    rarity: 'comun',
    pillar: 'fiabilidad',
    effect: 'Recuperas archivos borrados o cifrados por ransomware (con una pequeña multa).',
    niche:
      'Una vez activado no se puede desactivar, solo suspender. Guarda todas las versiones: sin una regla de ciclo de vida, la factura crece.',
  },
  bloqueo_publico: {
    id: 'bloqueo_publico',
    name: 'Bloqueo de acceso público',
    short: 'Privado',
    cards: ['s3'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'Anula «Bucket expuesto».',
    niche: 'Desde abril de 2023 viene activado por defecto en los buckets nuevos de S3.',
  },
  object_lock: {
    id: 'object_lock',
    name: 'Object Lock',
    short: 'Lock',
    cards: ['s3'],
    fixed: 1,
    rarity: 'rara',
    pillar: 'seguridad',
    requires: 'versionado',
    effect: 'Nadie puede borrar ni pisar archivos: el ransomware no te hace nada. Requiere Versionado.',
    niche: 'Modelo WORM (se escribe una vez, se lee muchas). Solo funciona con el versionado activado.',
  },
  replicacion: {
    id: 'replicacion',
    name: 'Replicación entre regiones',
    short: 'CRR',
    cards: ['s3'],
    fixed: 3,
    rarity: 'poco_comun',
    pillar: 'fiabilidad',
    requires: 'versionado',
    effect: 'Con Route 53: un sitio estático sobrevive a «Región caída». Requiere Versionado.',
    niche: 'La replicación entre regiones exige versionado en el bucket de origen y en el de destino.',
  },
  conc_reservada: {
    id: 'conc_reservada',
    name: 'Concurrencia reservada',
    short: 'Tope',
    cards: ['lambda'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'costos',
    effect: 'Anula «Bucle infinito en Lambda».',
    niche:
      'Limita cuántas copias de la función corren a la vez y así pone tope al gasto. AWS ya corta algunos bucles recursivos (por ejemplo entre Lambda, SQS y SNS), pero no todos.',
  },
  conc_aprovisionada: {
    id: 'conc_aprovisionada',
    name: 'Concurrencia aprovisionada',
    short: 'Caliente',
    cards: ['lambda'],
    fixed: 4,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    effect: 'Sin arranques en frío: anula «Arranques en frío». Se paga aunque no se use.',
    niche: 'Mantiene entornos de ejecución ya iniciados y listos para responder.',
  },
  dlq: {
    id: 'dlq',
    name: 'Cola de mensajes fallidos',
    short: 'DLQ',
    cards: ['sqs', 'lambda'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Mensaje veneno».',
    niche: 'Tras N intentos fallidos (maxReceiveCount) el mensaje se aparta a otra cola para revisarlo después.',
  },
  fifo: {
    id: 'fifo',
    name: 'Cola FIFO',
    short: 'FIFO',
    cards: ['sqs'],
    fixed: 0,
    rarity: 'poco_comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Cobro duplicado», pero la cola guarda la mitad (menos capacidad).',
    niche:
      'La cola estándar entrega cada mensaje al menos una vez y puede repetirlo. FIFO respeta el orden y procesa exactamente una vez, con menos capacidad.',
  },
  health_checks: {
    id: 'health_checks',
    name: 'Health checks',
    short: 'Health',
    cards: ['alb'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Despliegue roto»: el ALB deja de mandar tráfico a las instancias que fallan.',
    niche: 'El balanceador comprueba cada destino y solo envía tráfico a los que responden bien.',
  },
  cache_api: {
    id: 'cache_api',
    name: 'Caché de API',
    short: 'Caché',
    cards: ['apigateway'],
    fixed: 2,
    rarity: 'poco_comun',
    pillar: 'rendimiento',
    effect: 'API Gateway responde el 30 % de las lecturas sin llegar a tu cómputo.',
    niche: 'La caché existe en las REST API de API Gateway, no en las HTTP API.',
  },
  oac: {
    id: 'oac',
    name: 'Origin Access Control',
    short: 'OAC',
    cards: ['cloudfront'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'El bucket solo se lee a través de CloudFront: anula «Bucket expuesto».',
    niche: 'Con OAC el bucket sigue siendo privado y solo CloudFront puede leerlo.',
  },
  invalidacion: {
    id: 'invalidacion',
    name: 'Invalidación al desplegar',
    short: 'Invalida',
    cards: ['cloudfront'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'excelencia',
    effect: 'Anula «Error publicado en caché».',
    niche: 'Invalidar rutas borra la copia en caché. Las primeras 1.000 rutas invalidadas al mes son gratis.',
  },
  mfa: {
    id: 'mfa',
    name: 'MFA',
    short: 'MFA',
    cards: ['iam'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'Anula «Phishing a la consola». Cuenta en la Auditoría.',
    niche: 'Con un segundo factor, una contraseña robada no basta para entrar.',
  },
  roles: {
    id: 'roles',
    name: 'Roles en lugar de llaves',
    short: 'Roles',
    cards: ['iam'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'Anula «Llave subida a GitHub».',
    niche:
      'Los roles dan credenciales temporales: no hay llave fija que filtrar. Hay bots que buscan llaves en repos públicos en minutos, y AWS puede aplicar una política de cuarentena a una llave expuesta.',
  },
  rotacion: {
    id: 'rotacion',
    name: 'Rotación automática',
    short: 'Rota',
    cards: ['kms'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'seguridad',
    effect: 'Cuenta en la Auditoría.',
    niche:
      'KMS rota el material de la clave cada año (o entre 90 y 2.560 días). Guarda el material viejo para descifrar lo anterior y no vuelve a cifrar los datos. El material nunca sale de KMS sin cifrar.',
  },
  acceso_produccion: {
    id: 'acceso_produccion',
    name: 'Acceso a producción',
    short: 'Prod',
    cards: ['ses'],
    fixed: 0,
    rarity: 'comun',
    pillar: 'excelencia',
    effect: 'Anula «Sigues en el sandbox de SES».',
    niche:
      'Las cuentas nuevas de SES empiezan en sandbox: solo envían a direcciones verificadas y con límites bajos. Para salir se pide acceso a producción con un caso al soporte de AWS.',
  },
  throughput: {
    id: 'throughput',
    name: 'Throughput aprovisionado',
    short: 'Reservado',
    cards: ['bedrock'],
    fixed: 10,
    rarity: 'poco_comun',
    pillar: 'fiabilidad',
    effect: 'Anula «Cuota de tokens agotada». Se paga por hora aunque no se use.',
    niche:
      'Bedrock limita los tokens por minuto de cada modelo por cuenta y región. El throughput aprovisionado reserva capacidad del modelo a cambio de un pago por hora.',
  },
}

export const CONFIG_IDS = Object.keys(CONFIGS) as ConfigId[]

/** Las opciones que se eligen en el tablero (tipos e interruptores) no ocupan ranura. */
export const usesSlot = (c: ConfigId) => CONFIGS[c].group !== 'tipo' && !CONFIGS[c].toggle

/** Se desbloquean para todas las cartas compatibles en vez de aplicarse a una. */
export const isUnlockable = (c: ConfigId) => CONFIGS[c].group === 'tipo' || CONFIGS[c].toggle === true

/** Interruptores que se activan carta por carta en el tablero. */
export const TOGGLE_IDS: ConfigId[] = ['spot', 'multi_az']

/** Clases de cada servicio, en el orden en que se muestran (la base no está en la lista). */
export const CLASSES: Partial<Record<CardId, ConfigId[]>> = {}
for (const id of Object.keys(CONFIGS) as ConfigId[]) {
  const owner = CONFIGS[id].classOf
  if (owner) (CLASSES[owner] ??= []).push(id)
}

/** Clases disponibles desde el inicio, sin comprarlas: la opción económica de cada servicio. */
export const FREE_CLASSES: ConfigId[] = ['tipo_t', 's3_it', 'rds_t', 'ddb_aprov']

/** La clase de base de cada servicio con clases (la que trae la carta sin configurar). */
export const BASE_CLASS: Partial<
  Record<CardId, { title: string; label: string; role: string; capacity: string; cost: string; summary: string }>
> = {
  ec2: {
    title: 'Tipo de instancia',
    label: 'm',
    role: 'uso general',
    capacity: '100k',
    cost: '$18/día',
    summary: 'Uso general: capacidad fija en una sola zona.',
  },
  s3: {
    title: 'Clase de almacenamiento',
    label: 'Standard',
    role: 'acceso frecuente',
    capacity: '',
    cost: 'guardar $0,10 · leer $0,01',
    summary: 'Para archivos que se leen seguido.',
  },
  rds: {
    title: 'Clase de instancia',
    label: 'db.m',
    role: 'uso general',
    capacity: '120k',
    cost: '$15/día',
    summary: 'Base relacional de uso general.',
  },
  dynamodb: {
    title: 'Modo de capacidad',
    label: 'Bajo demanda',
    role: 'escala sola',
    capacity: 'hasta 400k',
    cost: 'por solicitud',
    summary: 'Escala sola con la demanda; pagas cada solicitud.',
  },
  lambda: {
    title: 'Arquitectura',
    label: 'x86',
    role: 'estándar',
    capacity: 'hasta 300k',
    cost: 'por solicitud',
    summary: 'Procesadores x86: la opción por defecto.',
  },
  aurora: {
    title: 'Modo',
    label: 'Aprovisionada',
    role: 'capacidad fija',
    capacity: '300k',
    cost: '$32/día',
    summary: 'Capacidad fija con copias en 3 zonas.',
  },
}

/** La clase que tiene puesta una carta (null = la de base). */
export function classOf(cfg: readonly ConfigId[] | undefined): ConfigId | null {
  return cfg?.find((c) => CONFIGS[c].group === 'tipo') ?? null
}

export interface ClassRow {
  id: ConfigId | null
  label: string
  role: string
  capacity: string
  cost: string
  summary: string
}

/** Las filas de la lista de clases de un servicio (null si no tiene clases). */
export function classRows(cardId: CardId): ClassRow[] | null {
  const base = BASE_CLASS[cardId]
  const list = CLASSES[cardId]
  if (!base || !list) return null
  return [
    { id: null, label: base.label, role: base.role, capacity: base.capacity, cost: base.cost, summary: base.summary },
    ...list.map((id) => {
      const def = CONFIGS[id]
      return {
        id,
        label: def.label ?? def.short,
        role: def.role ?? '',
        capacity: def.capacityText ?? '',
        cost: def.costText ?? '',
        summary: def.summary ?? def.effect,
      }
    }),
  ]
}

/** El nombre que muestra una carta con su clase: «EC2 c», «S3 Glacier», «RDS db.t». */
export function displayName(cfg: readonly ConfigId[] | undefined, baseName: string): string {
  const cls = classOf(cfg)
  if (!cls || CONFIGS[cls].classOf === 'ec2') return baseName
  return `${baseName} ${CONFIGS[cls].label ?? ''}`.trim()
}

/** Tipo de instancia → carta de EC2 equivalente (para la simulación y el arte). */
export const TYPE_CARD: Partial<Record<ConfigId, CardId>> = {
  tipo_t: 'ec2_t',
  tipo_c: 'ec2_c',
  tipo_r: 'ec2_r',
  tipo_i: 'ec2_i',
  tipo_g: 'ec2_g',
}

/** El servicio que realmente representa una carta con sus configuraciones (EC2 + tipo c = EC2 c). */
export function effectiveId(id: CardId, cfg: readonly ConfigId[] | undefined): CardId {
  if (id !== 'ec2' || !cfg) return id
  for (const c of cfg) {
    const typed = TYPE_CARD[c]
    if (typed) return typed
  }
  return id
}

/** Costo fijo diario de las configuraciones de una carta. */
export function configCost(cfg: readonly ConfigId[] | undefined): number {
  return (cfg ?? []).reduce((sum, c) => sum + CONFIGS[c].fixed, 0)
}

/** Por qué no se puede aplicar una configuración a una carta (null si se puede). */
export function configBlocker(
  card: { id: CardId; cfg?: readonly ConfigId[] },
  configId: ConfigId,
  fromShopCard = false,
): string | null {
  const def = CONFIGS[configId]
  const cfg = card.cfg ?? []
  if (!def.cards.includes(card.id)) return 'No aplica a este servicio'
  if (cfg.includes(configId)) return 'Ya la tiene'
  if (def.group === 'tipo' || def.toggle) return 'Se elige al colocar la carta'
  if (def.onlyNew && !fromShopCard) return 'Solo al crear el recurso'
  if (cfg.filter(usesSlot).length >= CONFIG_SLOTS) return 'Sin ranuras libres'
  if (def.group && cfg.some((c) => CONFIGS[c].group === def.group)) return 'Ya tiene un tipo'
  if (def.requires && !cfg.includes(def.requires)) return `Requiere ${CONFIGS[def.requires].name}`
  return null
}
