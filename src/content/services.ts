// Servicios (cartas) y lo que se aprende en el mercado. Descripciones en lenguaje simple y fieles a AWS.
import type {
  Ec2Size,
  Lane,
  OptionId,
  RdsSize,
  S3Class,
  ServiceId,
  TechId,
} from '../engine/types.ts'
import { BALANCE } from './balance.ts'

export interface ServiceDef {
  id: ServiceId
  name: string
  lane: Lane
  art: string
  /** Qué es y para qué sirve, en una o dos frases. */
  desc: string
  /** Lo que se aprende para poder colocarlo. */
  tech: TechId
}

export const SERVICES: Record<ServiceId, ServiceDef> = {
  ec2: {
    id: 'ec2',
    name: 'EC2',
    lane: 'computo',
    art: 'carta-ec2-m',
    desc: 'Servidor virtual. Tú administras lo que corre adentro y pagas cada hora que está encendido.',
    tech: 'ec2',
  },
  rds: {
    id: 'rds',
    name: 'RDS',
    lane: 'datos',
    art: 'carta-rds',
    desc: 'Base de datos relacional administrada: AWS la instala, la parcha y hace copias automáticas.',
    tech: 'rds',
  },
  s3: {
    id: 's3',
    name: 'S3',
    lane: 'datos',
    art: 'carta-s3',
    desc: 'Almacenamiento de objetos (fotos, documentos) casi ilimitado y muy durable. No vive en el disco de un servidor.',
    tech: 's3',
  },
  alb: {
    id: 'alb',
    name: 'ALB',
    lane: 'entrada',
    art: 'carta-alb',
    desc: 'Balanceador de carga: reparte las visitas entre varios servidores y deja de enviar a los que fallan.',
    tech: 'alb',
  },
  cloudfront: {
    id: 'cloudfront',
    name: 'CloudFront',
    lane: 'entrada',
    art: 'carta-cloudfront',
    desc: 'Red de entrega de contenido (CDN): guarda copias de lo que no cambia, como imágenes y estilos, cerca de los usuarios.',
    tech: 'cloudfront',
  },
  elasticache: {
    id: 'elasticache',
    name: 'ElastiCache',
    lane: 'datos',
    art: 'carta-elasticache',
    desc: 'Caché en memoria: guarda el resultado de consultas repetidas para no preguntarle a la base de datos cada vez.',
    tech: 'elasticache',
  },
  backup: {
    id: 'backup',
    name: 'AWS Backup',
    lane: 'gestion',
    art: 'carta-backup',
    desc: 'Programa copias de seguridad de tus recursos y las guarda para restaurarlas cuando las necesites.',
    tech: 'backup',
  },
  kms: {
    id: 'kms',
    name: 'KMS',
    lane: 'gestion',
    art: 'carta-kms',
    desc: 'Crea y administra las claves con que se cifran tus datos.',
    tech: 'kms',
  },
  savings: {
    id: 'savings',
    name: 'Savings Plans',
    lane: 'gestion',
    art: 'carta-savings',
    desc: 'Descuento en cómputo a cambio de comprometerte a gastar un monto fijo por hora durante 1 o 3 años.',
    tech: 'savings',
  },
}

/** Ilustración de respaldo por carril, si falta la de la carta. */
export const LANE_ART: Record<Lane, string> = {
  entrada: 'carta-borde',
  computo: 'carta-computo',
  datos: 'carta-datos',
  gestion: 'carta-seguridad',
}

export const LANES: { id: Lane; name: string }[] = [
  { id: 'entrada', name: 'Entrada' },
  { id: 'computo', name: 'Cómputo' },
  { id: 'datos', name: 'Datos' },
  { id: 'gestion', name: 'Gestión' },
]

export interface SizeDef {
  label: string
  desc: string
  tech: TechId
  art?: string
}

// Escalar hacia arriba es subir de tamaño dentro de una familia: cada tamaño duplica CPU, memoria y
// precio. La familia t (ampliable) es la más barata para tráfico bajo.
export const EC2_SIZES: Record<Ec2Size, SizeDef> = {
  small: {
    label: 't3.small',
    desc: 'Familia t, ampliable: barata, para tráfico bajo.',
    tech: 'ec2',
    art: 'carta-ec2-t',
  },
  large: {
    label: 'm5.large',
    desc: 'Uso general: el doble de capacidad que small.',
    tech: 'ec2_large',
    art: 'carta-ec2-m',
  },
  xlarge: {
    label: 'm5.xlarge',
    desc: 'El tamaño siguiente: el doble de CPU, memoria y precio que large.',
    tech: 'ec2_xlarge',
    art: 'carta-ec2-c',
  },
}

export const RDS_SIZES: Record<RdsSize, SizeDef> = {
  small: { label: 'db.t3.small', desc: 'Barata, para cargas moderadas.', tech: 'rds' },
  large: {
    label: 'db.m5.large',
    desc: 'Más CPU y memoria: atiende más consultas.',
    tech: 'rds_large',
  },
}

export const S3_CLASSES: Record<S3Class, SizeDef> = {
  standard: { label: 'Standard', desc: 'Acceso inmediato, guardado en varias zonas.', tech: 's3' },
  onezone: {
    label: 'One Zone-IA',
    desc: 'Más barata, pero guarda en una sola zona: si la zona falla, no se puede leer.',
    tech: 's3_onezone',
  },
  glacier: {
    label: 'Glacier Flexible Retrieval',
    desc: 'Archivo muy barato; recuperar un objeto tarda de minutos a horas. (Otra clase, Glacier Instant Retrieval, responde al instante, pero cuesta más).',
    tech: 's3_glacier',
    art: 'carta-glacier',
  },
}

export interface OptionDef {
  id: OptionId
  name: string
  short: string
  service: ServiceId
  desc: string
  tech: TechId
}

export const OPTIONS: Record<OptionId, OptionDef> = {
  bd: {
    id: 'bd',
    name: 'Base de datos propia',
    short: 'Base de datos',
    service: 'ec2',
    desc: 'Instalas tú un motor de base de datos (por ejemplo MySQL) en este servidor. Es barato, pero las copias, los parches y las fallas corren por tu cuenta.',
    tech: 'ec2',
  },
  asg: {
    id: 'asg',
    name: 'Auto Scaling',
    short: 'Auto Scaling',
    service: 'ec2',
    desc: `Grupo que agrega o quita servidores según la demanda (hasta ${BALANCE.asgMax}) y reemplaza los que fallan, en cualquier zona. Para repartir las visitas entre ellos necesitas un balanceador (ALB).`,
    tech: 'asg',
  },
  multi_az: {
    id: 'multi_az',
    name: 'Multi-AZ',
    short: 'Multi-AZ',
    service: 'rds',
    desc: 'Mantiene una copia en espera en otra zona. Si la zona principal falla, la base cambia sola a la copia. Cuesta el doble.',
    tech: 'multi_az',
  },
  replica: {
    id: 'replica',
    name: 'Réplica de lectura',
    short: 'Réplica',
    service: 'rds',
    desc: 'Copia en otra zona que atiende solo lecturas; las escrituras siguen yendo a la principal. Si la principal cae, hay que promoverla a mano.',
    tech: 'replica',
  },
  versionado: {
    id: 'versionado',
    name: 'Control de versiones',
    short: 'Versiones',
    service: 's3',
    desc: 'S3 guarda cada versión de un objeto: si alguien lo sobrescribe o lo borra, recuperas la anterior.',
    tech: 'versionado',
  },
  ciclo_vida: {
    id: 'ciclo_vida',
    name: 'Ciclo de vida a Glacier',
    short: 'Ciclo de vida',
    service: 's3',
    desc: 'Regla que mueve sola los objetos que nadie lee desde hace tiempo a Glacier, mucho más barato.',
    tech: 'ciclo_vida',
  },
}

export interface TechDef {
  id: TechId
  name: string
  /** Qué es, sin decir en qué nivel sirve. */
  desc: string
  price: number
  art: string
}

const tech = (id: TechId, name: string, desc: string, price: number, art: string): TechDef => ({
  id,
  name,
  desc,
  price,
  art,
})

// Precios pensados para que no alcance para todo: cada compra es una decisión.
export const TECH: Record<TechId, TechDef> = {
  ec2: tech('ec2', 'EC2 t3.small', SERVICES.ec2.desc, 0, 'carta-ec2-t'),
  ec2_large: tech(
    'ec2_large',
    'EC2 m5.large',
    'Servidor del doble de tamaño que small: atiende el doble de visitas.',
    60,
    'carta-ec2-m',
  ),
  ec2_xlarge: tech(
    'ec2_xlarge',
    'EC2 m5.xlarge',
    'El tamaño siguiente a large: el doble de CPU, memoria y precio.',
    80,
    'carta-ec2-c',
  ),
  rds: tech('rds', 'RDS', SERVICES.rds.desc, 80, 'carta-rds'),
  rds_large: tech(
    'rds_large',
    'RDS db.m5.large',
    'Base de datos de mayor tamaño: atiende más consultas.',
    70,
    'carta-rds',
  ),
  s3: tech('s3', 'S3', SERVICES.s3.desc, 70, 'carta-s3'),
  s3_glacier: tech(
    's3_glacier',
    'S3 Glacier Flexible Retrieval',
    S3_CLASSES.glacier.desc,
    50,
    'carta-glacier',
  ),
  s3_onezone: tech('s3_onezone', 'S3 One Zone-IA', S3_CLASSES.onezone.desc, 80, 'carta-s3'),
  alb: tech('alb', 'ALB', SERVICES.alb.desc, 90, 'carta-alb'),
  asg: tech('asg', 'Auto Scaling (opción de EC2)', OPTIONS.asg.desc, 120, 'carta-computo'),
  cloudfront: tech('cloudfront', 'CloudFront', SERVICES.cloudfront.desc, 60, 'carta-cloudfront'),
  elasticache: tech(
    'elasticache',
    'ElastiCache',
    SERVICES.elasticache.desc,
    130,
    'carta-elasticache',
  ),
  savings: tech('savings', 'Savings Plans', SERVICES.savings.desc, 60, 'carta-savings'),
  multi_az: tech('multi_az', 'Multi-AZ (opción de RDS)', OPTIONS.multi_az.desc, 140, 'carta-rds'),
  backup: tech('backup', 'AWS Backup', SERVICES.backup.desc, 90, 'carta-backup'),
  replica: tech(
    'replica',
    'Réplica de lectura (opción de RDS)',
    OPTIONS.replica.desc,
    130,
    'carta-rds',
  ),
  versionado: tech(
    'versionado',
    'Control de versiones (opción de S3)',
    OPTIONS.versionado.desc,
    90,
    'carta-s3',
  ),
  ciclo_vida: tech(
    'ciclo_vida',
    'Ciclo de vida a Glacier (opción de S3)',
    OPTIONS.ciclo_vida.desc,
    110,
    'carta-glacier',
  ),
  kms: tech('kms', 'KMS', SERVICES.kms.desc, 70, 'carta-kms'),
}

/** Lo que se tiene al empezar la campaña. */
export const START_TECH: TechId[] = ['ec2']
