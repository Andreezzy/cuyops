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

export const EC2_SIZES: Record<Ec2Size, SizeDef> = {
  t: { label: 't', desc: 'Barata, para poco tráfico.', tech: 'ec2', art: 'carta-ec2-t' },
  m: { label: 'm', desc: 'Equilibrio entre CPU y memoria.', tech: 'ec2_m', art: 'carta-ec2-m' },
  c: {
    label: 'c',
    desc: 'Más CPU por servidor: atiende más visitas.',
    tech: 'ec2_c',
    art: 'carta-ec2-c',
  },
}

export const RDS_SIZES: Record<RdsSize, SizeDef> = {
  t: { label: 'db.t', desc: 'Barata, para cargas moderadas.', tech: 'rds' },
  m: { label: 'db.m', desc: 'Más CPU y memoria: atiende más consultas.', tech: 'rds_m' },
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
    desc: 'Archivo muy barato; recuperar un objeto tarda de minutos a horas.',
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
    desc: `Grupo que agrega o quita servidores según la demanda (hasta ${BALANCE.asgMax}) y reemplaza los que fallan, en cualquier zona. Necesita un ALB que reparta.`,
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

export const TECH: Record<TechId, TechDef> = {
  ec2: { id: 'ec2', name: 'EC2 t', desc: SERVICES.ec2.desc, price: 0, art: 'carta-ec2-t' },
  ec2_m: {
    id: 'ec2_m',
    name: 'EC2 clase m',
    desc: 'Servidor con más CPU y memoria que la clase t.',
    price: 40,
    art: 'carta-ec2-m',
  },
  ec2_c: {
    id: 'ec2_c',
    name: 'EC2 clase c',
    desc: 'Servidor optimizado para cómputo: atiende muchas más visitas que uno m.',
    price: 60,
    art: 'carta-ec2-c',
  },
  rds: { id: 'rds', name: 'RDS', desc: SERVICES.rds.desc, price: 50, art: 'carta-rds' },
  rds_m: {
    id: 'rds_m',
    name: 'RDS db.m',
    desc: 'Base de datos con más CPU y memoria: atiende más consultas.',
    price: 60,
    art: 'carta-rds',
  },
  s3: { id: 's3', name: 'S3', desc: SERVICES.s3.desc, price: 50, art: 'carta-s3' },
  s3_glacier: {
    id: 's3_glacier',
    name: 'S3 Glacier',
    desc: S3_CLASSES.glacier.desc,
    price: 40,
    art: 'carta-glacier',
  },
  s3_onezone: {
    id: 's3_onezone',
    name: 'S3 One Zone-IA',
    desc: S3_CLASSES.onezone.desc,
    price: 40,
    art: 'carta-s3',
  },
  alb: { id: 'alb', name: 'ALB', desc: SERVICES.alb.desc, price: 60, art: 'carta-alb' },
  asg: { id: 'asg', name: 'Auto Scaling', desc: OPTIONS.asg.desc, price: 70, art: 'carta-computo' },
  cloudfront: {
    id: 'cloudfront',
    name: 'CloudFront',
    desc: SERVICES.cloudfront.desc,
    price: 50,
    art: 'carta-cloudfront',
  },
  elasticache: {
    id: 'elasticache',
    name: 'ElastiCache',
    desc: SERVICES.elasticache.desc,
    price: 70,
    art: 'carta-elasticache',
  },
  savings: {
    id: 'savings',
    name: 'Savings Plans',
    desc: SERVICES.savings.desc,
    price: 50,
    art: 'carta-savings',
  },
  multi_az: {
    id: 'multi_az',
    name: 'RDS Multi-AZ',
    desc: OPTIONS.multi_az.desc,
    price: 70,
    art: 'carta-rds',
  },
  backup: {
    id: 'backup',
    name: 'AWS Backup',
    desc: SERVICES.backup.desc,
    price: 40,
    art: 'carta-backup',
  },
  replica: {
    id: 'replica',
    name: 'Réplica de lectura',
    desc: OPTIONS.replica.desc,
    price: 70,
    art: 'carta-rds',
  },
  versionado: {
    id: 'versionado',
    name: 'Versiones de S3',
    desc: OPTIONS.versionado.desc,
    price: 40,
    art: 'carta-s3',
  },
  ciclo_vida: {
    id: 'ciclo_vida',
    name: 'Ciclo de vida de S3',
    desc: OPTIONS.ciclo_vida.desc,
    price: 50,
    art: 'carta-glacier',
  },
  kms: { id: 'kms', name: 'KMS', desc: SERVICES.kms.desc, price: 40, art: 'carta-kms' },
}

/** Lo que se tiene al empezar la campaña. */
export const START_TECH: TechId[] = ['ec2']
