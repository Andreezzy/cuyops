import type { PracticeId, UpgradeId } from '../engine/types.ts'

export type PracticeKind = '+' | '×' | '∞' | '$' | '⚡'

export interface PracticeDef {
  id: PracticeId
  name: string
  price: number
  kind: PracticeKind
  effect: string
  concept: string
}

export const PRACTICES: Record<PracticeId, PracticeDef> = {
  multi_az: {
    id: 'multi_az',
    name: 'Multi-AZ',
    price: 6,
    kind: '⚡',
    effect: 'EC2, RDS y ElastiCache resisten la falla de una AZ. Cumple «alta disponibilidad».',
    concept: 'Desplegar en varias zonas de disponibilidad elimina el punto único de falla zonal.',
  },
  auto_scaling: {
    id: 'auto_scaling',
    name: 'Auto Scaling',
    price: 5,
    kind: '⚡',
    effect: 'Con ALB, cada EC2 escala hasta 3× su capacidad pagando 0,20 por mil extra.',
    concept: 'Agrega o quita instancias según la demanda: elasticidad con servidores.',
  },
  menor_privilegio: {
    id: 'menor_privilegio',
    name: 'Menor privilegio',
    price: 4,
    kind: '+',
    effect: 'IAM da +0,5 Satisfacción en vez de +0,2.',
    concept: 'Otorga solo los permisos necesarios para cada tarea.',
  },
  savings_plans: {
    id: 'savings_plans',
    name: 'Compute Savings Plans',
    price: 6,
    kind: '$',
    effect: 'EC2, Fargate y Lambda cuestan −30 %.',
    concept: 'Descuento a cambio de comprometer un gasto de cómputo por hora durante 1 o 3 años.',
  },
  reservadas: {
    id: 'reservadas',
    name: 'Instancias reservadas',
    price: 5,
    kind: '⚡',
    effect: 'EC2 y RDS cuestan −50 %, pero no puedes retirarlas del tablero.',
    concept: 'Reservar capacidad a largo plazo abarata, a cambio de compromiso.',
  },
  spot: {
    id: 'spot',
    name: 'Instancias Spot',
    price: 4,
    kind: '⚡',
    effect: 'EC2 cuesta −70 %, pero cada día puede interrumpirse (1 en 6) y dar 0.',
    concept: 'Capacidad sobrante con gran descuento que AWS puede recuperar con poco aviso.',
  },
  nivel_gratuito: {
    id: 'nivel_gratuito',
    name: 'Nivel gratuito',
    price: 3,
    kind: '$',
    effect: 'Las primeras 20k solicitudes diarias de Lambda, DynamoDB y SQS son gratis. Solo acto 1.',
    concept: 'AWS ofrece beneficios gratuitos limitados para empezar.',
  },
  iac: {
    id: 'iac',
    name: 'Plantillas IaC',
    price: 6,
    kind: '⚡',
    effect: 'Empiezas cada contrato con 2 cartas de tu arquitectura anterior ya desplegadas.',
    concept: 'Infraestructura como código (CloudFormation, CDK): reproducible y versionada.',
  },
  graviton: {
    id: 'graviton',
    name: 'Graviton',
    price: 5,
    kind: '×',
    effect: 'EC2, Fargate y Lambda: +20 % de capacidad y −20 % de costo.',
    concept: 'Procesadores Arm de AWS con mejor relación precio-rendimiento y menor consumo.',
  },
  responsabilidad: {
    id: 'responsabilidad',
    name: 'Responsabilidad compartida',
    price: 5,
    kind: '+',
    effect: '+0,1 Satisfacción por cada servicio administrado o serverless.',
    concept: 'Cuanto más administrado el servicio, más tareas operativas asume AWS.',
  },
  soporte_business: {
    id: 'soporte_business',
    name: 'Soporte Business',
    price: 7,
    kind: '⚡',
    effect: '+1 rediseño por contrato, Llamar a soporte es gratis y Trusted Advisor cuesta $0.',
    concept: 'Plan de soporte con acceso 24/7 a ingenieros y todas las comprobaciones de Trusted Advisor.',
  },
  multi_region: {
    id: 'multi_region',
    name: 'Multi-Región',
    price: 8,
    kind: '⚡',
    effect: 'Con Route 53: inmune a «Región caída» y +0,3 Satisfacción.',
    concept: 'Recuperación ante desastres entre regiones; solo si el RTO/RPO lo justifica.',
  },
  etiquetas: {
    id: 'etiquetas',
    name: 'Etiquetas de costos',
    price: 4,
    kind: '$',
    effect: '+10 % de la ganancia al cerrar si ningún día dio pérdida.',
    concept: 'Las etiquetas de asignación de costos muestran quién gasta qué.',
  },
  game_day: {
    id: 'game_day',
    name: 'Game Day',
    price: 6,
    kind: '⚡',
    effect: '+1 presupuesto de errores (al comprarla).',
    concept: 'Practicar fallas controladas (ingeniería del caos) para recuperarse mejor.',
  },
  devops: {
    id: 'devops',
    name: 'Cultura DevOps',
    price: 6,
    kind: '∞',
    effect: '+0,05 Satisfacción permanente por cada día sin solicitudes perdidas.',
    concept: 'Mejora continua: pequeños cambios frecuentes que se acumulan.',
  },
  cache_agresiva: {
    id: 'cache_agresiva',
    name: 'Caché agresiva',
    price: 5,
    kind: '×',
    effect: 'ElastiCache absorbe el 80 % de las lecturas en vez del 60 %.',
    concept: 'Un mayor índice de aciertos de caché descarga aún más la base de datos.',
  },
  eventos: {
    id: 'eventos',
    name: 'Orientado a eventos',
    price: 6,
    kind: '×',
    effect: '×1,5 Satisfacción con 2 o más cartas de Integración.',
    concept: 'Servicios que se comunican por eventos están más desacoplados.',
  },
  mvp: {
    id: 'mvp',
    name: 'Producto mínimo viable',
    price: 4,
    kind: '+',
    effect: '+0,8 Satisfacción si el tablero tiene 4 cartas o menos.',
    concept: 'Empezar simple: menos piezas, menos que operar.',
  },
  pruebas_carga: {
    id: 'pruebas_carga',
    name: 'Pruebas de carga',
    price: 4,
    kind: '⚡',
    effect: 'El pronóstico revela los 6 días del contrato.',
    concept: 'Probar la carga esperada antes de producción revela los límites.',
  },
  revision_wa: {
    id: 'revision_wa',
    name: 'Revisión Well-Architected',
    price: 7,
    kind: '×',
    effect: '×2 Satisfacción los días en que cubres los 6 pilares.',
    concept: 'La herramienta Well-Architected revisa tu carga contra los 6 pilares.',
  },
  backup: {
    id: 'backup',
    name: 'AWS Backup',
    price: 4,
    kind: '⚡',
    effect: 'Los días de incidente no pagan multa SLA.',
    concept: 'Copias de seguridad centralizadas para recuperarte de incidentes.',
  },
  startup_credits: {
    id: 'startup_credits',
    name: 'Créditos de startup',
    price: 3,
    kind: '$',
    effect: '+$40 al cerrar cada uno de los 3 primeros contratos; luego se agotan.',
    concept: 'Programas de créditos para startups que empiezan en la nube.',
  },
  landing_zone: {
    id: 'landing_zone',
    name: 'Landing zone multicuenta',
    price: 5,
    kind: '⚡',
    effect: '+1 cupo en Seguridad y operación.',
    concept: 'Organizations y Control Tower separan cargas en cuentas con controles comunes.',
  },
  region_cercana: {
    id: 'region_cercana',
    name: 'Región cercana',
    price: 4,
    kind: '+',
    effect: '+0,2 Satisfacción.',
    concept: 'Elegir la región cercana a tus usuarios reduce la latencia.',
  },
  monitoreo_sintetico: {
    id: 'monitoreo_sintetico',
    name: 'Monitoreo sintético',
    price: 5,
    kind: '∞',
    effect: '+0,1 Satisfacción permanente por cada contrato cumplido sin colapsos.',
    concept: 'Pruebas automáticas que simulan usuarios para detectar fallas antes que ellos.',
  },
}

export const PRACTICE_IDS = Object.keys(PRACTICES) as PracticeId[]

export interface UpgradeDef {
  id: UpgradeId
  name: string
  effect: string
  concept: string
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  ec2_nueva_gen: {
    id: 'ec2_nueva_gen',
    name: 'Nueva generación de EC2',
    effect: 'EC2 +50 % de capacidad.',
    concept: 'Las familias de instancias nuevas rinden más por el mismo precio.',
  },
  rds_replica: {
    id: 'rds_replica',
    name: 'Réplica de lectura',
    effect: 'RDS +100k de capacidad y +$6 fijos.',
    concept: 'Las réplicas de lectura reparten las consultas de solo lectura.',
  },
  lambda_cuota: {
    id: 'lambda_cuota',
    name: 'Aumento de cuota de Lambda',
    effect: 'Lambda +300k de capacidad.',
    concept: 'La cuota de concurrencia se puede aumentar con Service Quotas.',
  },
  dynamo_aprovisionada: {
    id: 'dynamo_aprovisionada',
    name: 'DynamoDB aprovisionada',
    effect: 'DynamoDB −40 % de costo, pero su capacidad queda fija en 200k.',
    concept: 'El modo aprovisionado es más barato con tráfico predecible, pero no absorbe picos.',
  },
  cloudfront_ttl: {
    id: 'cloudfront_ttl',
    name: 'TTL de caché más largo',
    effect: 'CloudFront sirve el 70 % de las lecturas desde caché.',
    concept: 'Un TTL mayor aumenta los aciertos de caché de la CDN.',
  },
  s3_tiering: {
    id: 's3_tiering',
    name: 'S3 Intelligent-Tiering',
    effect: 'S3 cuesta −50 %.',
    concept: 'Mueve objetos automáticamente a la clase de almacenamiento más económica.',
  },
}

export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[]
