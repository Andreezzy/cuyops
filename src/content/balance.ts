// Números de balance. Costos y capacidades relativos y simplificados: respetan qué se cobra por
// capacidad encendida y qué por uso, pero no son precios reales.
import type { BlockId, Ec2Size, RdsSize } from '../engine/types.ts'

export const BALANCE = {
  /** Visitas por hora que atiende cada clase de EC2 y su costo por día. */
  ec2: {
    small: { cap: 800, cost: 2 },
    large: { cap: 1600, cost: 4 },
    xlarge: { cap: 3200, cost: 8 },
  } satisfies Record<Ec2Size, { cap: number; cost: number }>,
  /** Consultas por hora que atiende cada clase de RDS y su costo por día. */
  rds: {
    small: { cap: 3000, cost: 3 },
    large: { cap: 5000, cost: 6 },
  } satisfies Record<RdsSize, { cap: number; cost: number }>,
  /** Consultas por hora que atiende una EC2 con la base de datos instalada, según su clase. */
  ec2Db: { small: 2000, large: 4000, xlarge: 8000 } satisfies Record<Ec2Size, number>,
  /** Con AWS Backup, tras perder el disco de la base se recupera la copia de anoche. */
  backupRestoreServed: 0.8,
  /** Máximo de instancias de un grupo de Auto Scaling. */
  asgMax: 4,
  cost: {
    s3: 1,
    alb: 2,
    cloudfront: 2,
    elasticache: 3,
    backup: 1,
    kms: 1,
    versionado: 1,
  },
  /** Parte de las lecturas repetibles que responde ElastiCache. */
  cacheHit: 0.7,
  /** Descuento de Savings Plans sobre el gasto de cómputo comprometido (el mínimo por hora). */
  savingsDiscount: 0.28,
  /** Avance por estado del día. */
  progress: { verde: 20, amarillo: 13, rojo: -10 },
  maxDays: 8,
  /** Días rojos que el cliente tolera antes de irse. */
  maxRed: 3,
  /** Parte atendida mínima para un día verde y para uno amarillo. */
  served: { verde: 0.99, amarillo: 0.8 },
  /** Pasarse del presupuesto en más de este factor deja el día en rojo. */
  overBudgetRed: 1.3,
  /** Días para 3 y 2 estrellas. */
  stars: { tres: 5, dos: 7 },
  /** Bloques del día: horas y parte del tráfico diario (por defecto). */
  blocks: [
    { id: 'madrugada', hours: 8, share: 0.06 },
    { id: 'dia', hours: 10, share: 0.44 },
    { id: 'noche', hours: 6, share: 0.5 },
  ] satisfies { id: BlockId; hours: number; share: number }[],
  /** Con el disco lleno, la app atiende esta parte (no puede guardar fotos nuevas). */
  diskFullServed: 0.5,
  /** Fotos en Glacier: tardan horas en recuperarse y la mayoría de las visitas no las ve. */
  glacierPhotosServed: 0.7,
  /** Costo extra por día de S3 tras «la factura de S3 se dispara», según la clase. */
  s3Bill: { standard: 8, onezone: 4, ciclo_vida: 1 },
  startMoney: 100,
} as const
