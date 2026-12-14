// Metadatos del Libro de Cartas y del Bazar del Cuy Mercader. Puro y derivado de BALANCE/SERVICES.
import type {
  CampaignState,
  Lane,
  Node,
  OptionId,
  ServiceId,
  TechId,
} from '../engine/types.ts'
import { BALANCE } from './balance.ts'
import { LEVELS } from './levels.ts'
import {
  EC2_SIZES,
  LANE_ART,
  OPTIONS,
  RDS_SIZES,
  S3_CLASSES,
  SERVICES,
  TECH,
  type SizeDef,
} from './services.ts'

export type TechKind = 'servicio' | 'tamano' | 'clase' | 'opcion'

export interface TechMeta {
  service: ServiceId
  kind: TechKind
  /** Tamaño o clase a preseleccionar al abrir esta mejora en el Visualizador 3D. */
  previewSize?: Node['size']
  /** Opción a activar al abrir esta mejora en el Visualizador 3D. */
  previewOpt?: OptionId
  /** Comentario breve del Cuy Mercader en el mostrador. */
  shopPitch: string
}

export const LANE_GUIDE: Record<
  Lane,
  { title: string; subtitle: string; role: string }
> = {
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
    role: 'Donde viven las reservas, consultas rápidas y archivos de clientes. Separar y respaldar bien los datos evita pérdidas críticas.',
  },
  gestion: {
    title: 'Gestión',
    subtitle: 'Respaldo, seguridad y costos',
    role: 'Herramientas transversales para programar copias, cifrar información y optimizar la factura cuando el uso es estable.',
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
    shopPitch:
      'El doble de capacidad que t3.small. Ideal cuando el cuello de botella está en el servidor web.',
  },
  ec2_xlarge: {
    service: 'ec2',
    kind: 'tamano',
    previewSize: 'xlarge',
    shopPitch:
      'Cuatro veces el servidor base en una sola máquina. Gran empuje, pero vigila su factura diaria.',
  },
  asg: {
    service: 'ec2',
    kind: 'opcion',
    previewOpt: 'asg',
    shopPitch:
      'Enciende servidores cuando llega el pico y los apaga después. Necesita un ALB en el tablero.',
  },
  rds: {
    service: 'rds',
    kind: 'servicio',
    previewSize: 'small',
    shopPitch:
      'Base relacional administrada: AWS hace las copias automáticas para no perder datos si falla un disco.',
  },
  rds_large: {
    service: 'rds',
    kind: 'tamano',
    previewSize: 'large',
    shopPitch:
      'Más CPU y memoria para la base de datos. Conviene solo cuando las consultas saturan RDS.',
  },
  multi_az: {
    service: 'rds',
    kind: 'opcion',
    previewOpt: 'multi_az',
    shopPitch:
      'Copia en espera en otra zona con cambio automático. Cuesta el doble, pero sobrevive a caídas de zona.',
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
      'Almacenamiento de objetos casi ilimitado fuera del servidor. Fotos y archivos quedan siempre a salvo.',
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
    shopPitch:
      'Archivo frío muy barato, pero recuperar objetos tarda horas. Úsalo para archivar, no para fotos al instante.',
  },
  versionado: {
    service: 's3',
    kind: 'opcion',
    previewOpt: 'versionado',
    shopPitch:
      'Guarda cada versión anterior en S3: el mejor salvavidas frente a borrados o sobrescrituras por error.',
  },
  ciclo_vida: {
    service: 's3',
    kind: 'opcion',
    previewOpt: 'ciclo_vida',
    shopPitch:
      'Mueve automáticamente los archivos viejos a Glacier y mantiene controlada la factura de S3.',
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
      'CDN global: sirve imágenes y estilos desde el borde. Brilla cuando hay bastante contenido estático.',
  },
  elasticache: {
    service: 'elasticache',
    kind: 'servicio',
    shopPitch:
      'Caché en memoria relámpago: absorbe consultas repetidas para aliviar una base de datos saturada.',
  },
  backup: {
    service: 'backup',
    kind: 'servicio',
    shopPitch:
      'Programa copias de seguridad. Resguarda datos, aunque restaurar lleva horas y no mantiene la web en pie.',
  },
  kms: {
    service: 'kms',
    kind: 'servicio',
    shopPitch:
      'Crea y administra claves para cifrar tus datos. Mejora la confidencialidad, no la capacidad ni disponibilidad.',
  },
  savings: {
    service: 'savings',
    kind: 'servicio',
    shopPitch:
      'Descuento en cómputo a cambio de comprometer gasto fijo por hora. Rinde mejor con tráfico estable.',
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
      return { cap, cost, summary: `1 sola zona · +$${BALANCE.s3Bill.onezone} vs +$${BALANCE.s3Bill.standard} en archivo` }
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
      return { cap, cost, summary: `Ahorro automático · +$${BALANCE.s3Bill.ciclo_vida} vs +$${BALANCE.s3Bill.standard}` }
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
  /** Mejoras de niveles futuros aún no reveladas. */
  hiddenUpgradesCount: number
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
  const hiddenUpgradesCount = upgrades.filter(
    (t) => !campaign.owned.includes(t) && !campaign.market.includes(t),
  ).length

  let status: ServiceDiscovery = 'oculta'
  if (owned) status = 'aprendida'
  else if (inMarket || marketUpgrades.length > 0) status = 'tienda'

  return { service, status, marketUpgrades, ownedUpgrades, hiddenUpgradesCount }
}

/** Tecnologías nuevas del siguiente cliente disponible (o del cliente en curso). */
export function currentFreshTechs(campaign: CampaignState): TechId[] {
  const activeLevelId =
    campaign.play?.status === 'jugando'
      ? campaign.play.levelId
      : (LEVELS.find((l) => campaign.stars[l.id] === undefined)?.id ?? null)
  if (!activeLevelId) return []
  const level = LEVELS.find((l) => l.id === activeLevelId)
  if (!level) return []
  return [...level.unlocks, ...level.decoys]
}

/** Tamaños o clases de un servicio disponibles para probar en el Visualizador 3D (aprendidos + en tienda). */
export function serviceSizes(service: ServiceId): Record<string, SizeDef> | null {
  if (service === 'ec2') return EC2_SIZES
  if (service === 'rds') return RDS_SIZES
  if (service === 's3') return S3_CLASSES
  return null
}

/** Opciones configurables de un servicio visibles en la campaña (aprendidas + en tienda). */
export function visibleServiceOptions(campaign: CampaignState, service: ServiceId) {
  return (Object.values(OPTIONS) as (typeof OPTIONS)[OptionId][]).filter(
    (o) =>
      o.service === service &&
      (campaign.owned.includes(o.tech) || campaign.market.includes(o.tech)),
  )
}

/** Notas pedagógicas para la Mesa de pruebas 3D sin requerir un nivel activo. */
export function sandboxNotes(node: Node): string[] {
  const notes: string[] = []
  if (node.service === 'ec2' && node.opts.includes('bd') && node.opts.includes('asg')) {
    notes.push(
      'Un servidor con base de datos propia no puede formar parte de un grupo de Auto Scaling.',
    )
  }
  if (node.service === 'ec2' && node.opts.includes('asg')) {
    notes.push(
      'Para repartir visitas entre los servidores de Auto Scaling en un cliente necesitarás colocar también un ALB.',
    )
  }
  if (node.service === 's3' && node.size === 'glacier') {
    notes.push(
      'Glacier Flexible Retrieval ahorra mucho en archivo frío, pero recuperar fotos al instante tarda de minutos a horas.',
    )
  }
  if (node.service === 's3' && node.size === 'onezone') {
    notes.push(
      'One Zone-IA almacena en una sola zona de disponibilidad: si esa zona cae, los archivos no se pueden leer.',
    )
  }
  if (node.service === 'rds' && node.opts.includes('replica') && !node.opts.includes('multi_az')) {
    notes.push(
      'Una réplica de lectura reparte lecturas, pero no reemplaza automáticamente a la base principal si cae su zona.',
    )
  }
  return notes
}

export function requiredTechsForNode(campaign: CampaignState, node: Node): TechId[] {
  const needed: TechId[] = []
  const base = SERVICES[node.service].tech
  if (!campaign.owned.includes(base)) needed.push(base)
  const sizes = serviceSizes(node.service)
  if (sizes && node.size) {
    const def = sizes[node.size]
    if (def && !campaign.owned.includes(def.tech) && !needed.includes(def.tech)) {
      needed.push(def.tech)
    }
  }
  for (const o of node.opts) {
    const optTech = OPTIONS[o].tech
    if (!campaign.owned.includes(optTech) && !needed.includes(optTech)) needed.push(optTech)
  }
  return needed
}

export function techNameList(techs: readonly TechId[]): string {
  return techs.map((t) => TECH[t].name).join(' + ')
}
