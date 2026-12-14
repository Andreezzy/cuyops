// Metadatos del Libro de Cartas y del Bazar del Cuy Mercader. Puro y derivado de BALANCE/SERVICES.
import type { CampaignState, Lane, Node, OptionId, ServiceId, TechId } from '../engine/types.ts'
import { BALANCE } from './balance.ts'
import { LEVELS } from './levels.ts'
import {
  EC2_SIZES,
  LANE_ART,
  OPTIONS,
  RDS_SIZES,
  S3_CLASSES,
  SERVICES,
  type SizeDef,
} from './services.ts'

export type TechKind = 'servicio' | 'tamano' | 'clase' | 'opcion'

export interface TechMeta {
  service: ServiceId
  kind: TechKind
  /** Tamaño o clase a preseleccionar al abrir esta mejora en la ficha del Libro. */
  previewSize?: Node['size']
  /** Opción a activar al abrir esta mejora en la ficha del Libro. */
  previewOpt?: OptionId
  /** Comentario del Cuy Mercader: qué es, nunca en qué cliente conviene (no adelanta señuelos). */
  shopPitch: string
}

export const LANE_GUIDE: Record<Lane, { title: string; subtitle: string; role: string }> = {
  entrada: {
    title: 'Entrada',
    subtitle: 'Borde y reparto de tráfico',
    role: 'Servicios que reciben primero a los usuarios: distribuyen visitas entre servidores sanos o entregan contenido fijo desde el borde.',
  },
  computo: {
    title: 'Cómputo',
    subtitle: 'Servidores que ejecutan la web',
    role: 'Instancias virtuales que procesan cada visita. Puedes escalarlas en tamaño, repartirlas entre zonas o automatizarlas con Auto Scaling.',
  },
  datos: {
    title: 'Datos',
    subtitle: 'Bases, caché y almacenamiento',
    role: 'Donde viven los datos de la web, las respuestas rápidas y los archivos de los clientes. Separar y respaldar bien los datos evita pérdidas críticas.',
  },
  gestion: {
    title: 'Gestión',
    subtitle: 'Respaldo, seguridad y costos',
    role: 'Herramientas transversales para programar copias, cifrar información y comprometer gasto a cambio de descuento.',
  },
}

export const TECH_KIND_LABEL: Record<TechKind, string> = {
  servicio: 'Servicio base',
  tamano: 'Tamaño',
  clase: 'Clase de S3',
  opcion: 'Opción',
}

export const TECH_META: Record<TechId, TechMeta> = {
  ec2: {
    service: 'ec2',
    kind: 'servicio',
    previewSize: 'small',
    shopPitch:
      'Nuestro servidor base. Con esto levantas cualquier web e incluso una base propia al empezar.',
  },
  ec2_large: {
    service: 'ec2',
    kind: 'tamano',
    previewSize: 'large',
    shopPitch: 'El doble de capacidad que t3.small, al doble de precio.',
  },
  ec2_xlarge: {
    service: 'ec2',
    kind: 'tamano',
    previewSize: 'xlarge',
    shopPitch: 'Cuatro veces la capacidad del servidor base, en una sola máquina.',
  },
  asg: {
    service: 'ec2',
    kind: 'opcion',
    previewOpt: 'asg',
    shopPitch:
      'Enciende servidores cuando llega el pico y los apaga después. Para repartir las visitas entre ellos hace falta un ALB.',
  },
  rds: {
    service: 'rds',
    kind: 'servicio',
    previewSize: 'small',
    shopPitch: 'Base relacional administrada: AWS la instala, la parcha y hace copias automáticas.',
  },
  rds_large: {
    service: 'rds',
    kind: 'tamano',
    previewSize: 'large',
    shopPitch: 'Base de datos de mayor tamaño: más CPU y memoria, al doble de precio.',
  },
  multi_az: {
    service: 'rds',
    kind: 'opcion',
    previewOpt: 'multi_az',
    shopPitch:
      'Mantiene una copia en espera en otra zona; si la principal falla, la base cambia sola a la copia. Cuesta el doble.',
  },
  replica: {
    service: 'rds',
    kind: 'opcion',
    previewOpt: 'replica',
    shopPitch:
      'Atiende lecturas extra en otra zona, aunque no reemplaza sola a la principal si esta se cae.',
  },
  s3: {
    service: 's3',
    kind: 'servicio',
    previewSize: 'standard',
    shopPitch:
      'Almacenamiento de objetos casi ilimitado fuera del servidor, con copias en varias zonas.',
  },
  s3_onezone: {
    service: 's3',
    kind: 'clase',
    previewSize: 'onezone',
    shopPitch:
      'Más barata que Standard en volúmenes altos, pero guarda en una sola zona: si cae esa zona, no se lee.',
  },
  s3_glacier: {
    service: 's3',
    kind: 'clase',
    previewSize: 'glacier',
    shopPitch: 'Archivo frío muy barato, pero recuperar un objeto tarda de minutos a horas.',
  },
  versionado: {
    service: 's3',
    kind: 'opcion',
    previewOpt: 'versionado',
    shopPitch:
      'Guarda cada versión de un objeto: si alguien lo sobrescribe o lo borra, recuperas la anterior.',
  },
  ciclo_vida: {
    service: 's3',
    kind: 'opcion',
    previewOpt: 'ciclo_vida',
    shopPitch: 'Regla que mueve sola a Glacier los archivos que nadie lee desde hace tiempo.',
  },
  alb: {
    service: 'alb',
    kind: 'servicio',
    shopPitch:
      'Reparte visitas entre varios servidores y deja de enviar tráfico al que falle con sus health checks.',
  },
  cloudfront: {
    service: 'cloudfront',
    kind: 'servicio',
    shopPitch:
      'CDN: guarda copias del contenido que no cambia, como imágenes y estilos, cerca de los usuarios.',
  },
  elasticache: {
    service: 'elasticache',
    kind: 'servicio',
    shopPitch:
      'Caché en memoria: guarda el resultado de consultas repetidas y lo responde sin preguntarle a la base.',
  },
  backup: {
    service: 'backup',
    kind: 'servicio',
    shopPitch:
      'Programa copias de seguridad de tus recursos y las guarda para restaurarlas cuando las necesites.',
  },
  kms: {
    service: 'kms',
    kind: 'servicio',
    shopPitch: 'Crea y administra las claves con que se cifran tus datos.',
  },
  savings: {
    service: 'savings',
    kind: 'servicio',
    shopPitch:
      'Descuento en cómputo a cambio de comprometerte a gastar un monto fijo por hora durante 1 o 3 años.',
  },
}

const intFmt = new Intl.NumberFormat('es', { maximumFractionDigits: 0, useGrouping: 'always' })

export interface TechStats {
  cap: string
  cost: string
  /** Resumen en una línea para tarjetas compactas. */
  summary: string
}

/** Capacidad/efecto y costo operativo diario ($/día) de cada tecnología, derivados de BALANCE. */
export function techStats(tech: TechId): TechStats {
  switch (tech) {
    case 'ec2': {
      const cap = `${intFmt.format(BALANCE.ec2.small.cap)} visitas/h (${intFmt.format(BALANCE.ec2Db.small)} consultas/h con BD)`
      const cost = `$${BALANCE.ec2.small.cost}/día`
      return { cap, cost, summary: `${intFmt.format(BALANCE.ec2.small.cap)} visitas/h · ${cost}` }
    }
    case 'ec2_large': {
      const cap = `${intFmt.format(BALANCE.ec2.large.cap)} visitas/h (${intFmt.format(BALANCE.ec2Db.large)} consultas/h con BD)`
      const cost = `$${BALANCE.ec2.large.cost}/día`
      return { cap, cost, summary: `${intFmt.format(BALANCE.ec2.large.cap)} visitas/h · ${cost}` }
    }
    case 'ec2_xlarge': {
      const cap = `${intFmt.format(BALANCE.ec2.xlarge.cap)} visitas/h (${intFmt.format(BALANCE.ec2Db.xlarge)} consultas/h con BD)`
      const cost = `$${BALANCE.ec2.xlarge.cost}/día`
      return { cap, cost, summary: `${intFmt.format(BALANCE.ec2.xlarge.cap)} visitas/h · ${cost}` }
    }
    case 'asg': {
      const cap = `Escala de 1 a ${BALANCE.asgMax} EC2 en Zonas A y B`
      const cost = `$${BALANCE.ec2.small.cost}–$${BALANCE.ec2.xlarge.cost}/día por servidor encendido`
      return { cap, cost, summary: `1 a ${BALANCE.asgMax} servidores · pago por uso` }
    }
    case 'rds': {
      const cap = `${intFmt.format(BALANCE.rds.small.cap)} consultas/h · copias automáticas`
      const cost = `$${BALANCE.rds.small.cost}/día`
      return { cap, cost, summary: `${intFmt.format(BALANCE.rds.small.cap)} consultas/h · ${cost}` }
    }
    case 'rds_large': {
      const cap = `${intFmt.format(BALANCE.rds.large.cap)} consultas/h · copias automáticas`
      const cost = `$${BALANCE.rds.large.cost}/día`
      return { cap, cost, summary: `${intFmt.format(BALANCE.rds.large.cap)} consultas/h · ${cost}` }
    }
    case 'multi_az': {
      const cap = 'Failover automático en Zonas A y B'
      const cost = `×2 costo de RDS ($${BALANCE.rds.small.cost * 2} o $${BALANCE.rds.large.cost * 2}/día)`
      return { cap, cost, summary: 'Failover Multi-AZ · ×2 costo de RDS' }
    }
    case 'replica': {
      const cap = `+${intFmt.format(BALANCE.rds.small.cap)} a +${intFmt.format(BALANCE.rds.large.cap)} lecturas/h en Zona B`
      const cost = `+$${BALANCE.rds.small.cost} o +$${BALANCE.rds.large.cost}/día`
      return { cap, cost, summary: '+100 % lecturas en Zona B · +costo base RDS' }
    }
    case 's3': {
      const cap = 'Objetos en varias zonas · acceso inmediato'
      const cost = `$${BALANCE.cost.s3}/día`
      return { cap, cost, summary: `Archivos ilimitados · ${cost}` }
    }
    case 's3_onezone': {
      const cap = 'Objetos en 1 sola zona (sin tolerancia a caída de zona)'
      const cost = `$${BALANCE.cost.s3}/día (+$${BALANCE.s3Bill.onezone} en archivo masivo)`
      return {
        cap,
        cost,
        summary: `1 sola zona · +$${BALANCE.s3Bill.onezone} vs +$${BALANCE.s3Bill.standard} en archivo`,
      }
    }
    case 's3_glacier': {
      const cap = 'Archivo frío (recuperar tarda minutos a horas)'
      const cost = `$${BALANCE.cost.s3}/día (archivo muy económico)`
      return { cap, cost, summary: 'Archivo frío · recuperación lenta' }
    }
    case 'versionado': {
      const cap = 'Recupera objetos borrados o sobrescritos'
      const cost = `+$${BALANCE.cost.versionado}/día sobre S3`
      return { cap, cost, summary: `Recuperación instantánea · +$${BALANCE.cost.versionado}/día` }
    }
    case 'ciclo_vida': {
      const cap = 'Mueve archivos antiguos a Glacier sin afectar acceso reciente'
      const cost = `Reduce pico de factura S3 (+$${BALANCE.s3Bill.ciclo_vida} vs +$${BALANCE.s3Bill.standard})`
      return {
        cap,
        cost,
        summary: `Ahorro automático · +$${BALANCE.s3Bill.ciclo_vida} vs +$${BALANCE.s3Bill.standard}`,
      }
    }
    case 'alb': {
      const cap = 'Reparte visitas entre varias EC2 y aísla fallas'
      const cost = `$${BALANCE.cost.alb}/día`
      return { cap, cost, summary: `Balanceo y health checks · ${cost}` }
    }
    case 'cloudfront': {
      const cap = 'Entrega contenido estático desde la red de borde'
      const cost = `$${BALANCE.cost.cloudfront}/día`
      return { cap, cost, summary: `CDN de estáticos · ${cost}` }
    }
    case 'elasticache': {
      const pct = Math.round(BALANCE.cacheHit * 100)
      const cap = `Responde ${pct} % de las lecturas repetidas en memoria`
      const cost = `$${BALANCE.cost.elasticache}/día`
      return { cap, cost, summary: `−${pct} % lecturas repetidas · ${cost}` }
    }
    case 'backup': {
      const pct = Math.round(BALANCE.backupRestoreServed * 100)
      const cap = `Copias programadas (restaura ~${pct} % tras pérdida de disco)`
      const cost = `$${BALANCE.cost.backup}/día`
      return { cap, cost, summary: `Copias programadas · ${cost}` }
    }
    case 'kms': {
      const cap = 'Claves administradas para cifrar tus datos'
      const cost = `$${BALANCE.cost.kms}/día`
      return { cap, cost, summary: `Cifrado de datos · ${cost}` }
    }
    case 'savings': {
      const pct = Math.round(BALANCE.savingsDiscount * 100)
      const cap = `−${pct} % sobre el cómputo fijo comprometido por hora`
      const cost = 'Sin costo propio'
      return { cap, cost, summary: `−${pct} % cómputo estable · Sin costo propio` }
    }
  }
}

export function techParentService(tech: TechId): ServiceId {
  return TECH_META[tech].service
}

export function techFallbackArt(tech: TechId): string {
  const service = SERVICES[TECH_META[tech].service]
  return LANE_ART[service.lane]
}

/** Todas las tecnologías de mejora (tamaños, clases y opciones) asociadas a un servicio. */
export function serviceUpgradeTechs(service: ServiceId): TechId[] {
  const baseTech = SERVICES[service].tech
  return (Object.keys(TECH_META) as TechId[]).filter(
    (t) => TECH_META[t].service === service && t !== baseTech,
  )
}

export type ServiceDiscovery = 'aprendida' | 'tienda' | 'oculta'

export interface ServiceBookInfo {
  service: ServiceId
  status: ServiceDiscovery
  /** Mejoras en el mercado aún no aprendidas. */
  marketUpgrades: TechId[]
  /** Mejoras ya aprendidas. */
  ownedUpgrades: TechId[]
}

export function serviceBookStatus(campaign: CampaignState, service: ServiceId): ServiceBookInfo {
  const baseTech = SERVICES[service].tech
  const owned = campaign.owned.includes(baseTech)
  const inMarket = campaign.market.includes(baseTech)
  const upgrades = serviceUpgradeTechs(service)
  const ownedUpgrades = upgrades.filter((t) => campaign.owned.includes(t))
  const marketUpgrades = upgrades.filter(
    (t) => campaign.market.includes(t) && !campaign.owned.includes(t),
  )

  let status: ServiceDiscovery = 'oculta'
  if (owned) status = 'aprendida'
  else if (inMarket || marketUpgrades.length > 0) status = 'tienda'

  return { service, status, marketUpgrades, ownedUpgrades }
}

/** Tecnologías nuevas del siguiente cliente disponible (o del cliente en curso). */
export function currentFreshTechs(campaign: CampaignState): TechId[] {
  // En el modo libre todo el catálogo está a la venta desde el inicio: nada es «nuevo».
  if (campaign.free) return []
  const activeLevelId =
    campaign.play?.status === 'jugando'
      ? campaign.play.levelId
      : (LEVELS.find((l) => campaign.stars[l.id] === undefined)?.id ?? null)
  if (!activeLevelId) return []
  const level = LEVELS.find((l) => l.id === activeLevelId)
  if (!level) return []
  return [...level.unlocks, ...level.decoys]
}

/** Tamaños o clases de un servicio, aprendidos o no. */
export function serviceSizes(service: ServiceId): Record<string, SizeDef> | null {
  if (service === 'ec2') return EC2_SIZES
  if (service === 'rds') return RDS_SIZES
  if (service === 's3') return S3_CLASSES
  return null
}

/** Todas las opciones configurables de un servicio, aprendidas o no. */
export function serviceOptions(service: ServiceId) {
  return (Object.values(OPTIONS) as (typeof OPTIONS)[OptionId][]).filter(
    (o) => o.service === service,
  )
}

/** Si una tecnología ya se aprendió, está en el mercado o todavía no llega. */
export type TechAvailability = 'aprendido' | 'mercado' | 'por_llegar'

export function techAvailability(campaign: CampaignState, tech: TechId): TechAvailability {
  if (campaign.owned.includes(tech)) return 'aprendido'
  if (campaign.market.includes(tech)) return 'mercado'
  return 'por_llegar'
}
