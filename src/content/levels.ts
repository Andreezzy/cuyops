// Niveles de la campaña. Cada cliente trae un caso real: lo nuevo del mercado es la lección y los
// señuelos son servicios reales que no resuelven ese caso.
import type { EventId, TechId } from '../engine/types.ts'

export interface LevelDef {
  id: number
  chapter: number
  client: string
  /** Rubro, para el retrato y el mapa. */
  kind: string
  emoji: string
  /** El caso contado por el cliente, sin nombrar servicios. */
  brief: string
  /** Presupuesto diario de nube del cliente ($). */
  budget: number
  /** Pago al completar el nivel ($). */
  pay: number
  /** Visitas por día (miles), una por cada día posible. */
  visits: number[]
  /** Eventos conocidos: el pronóstico los anuncia el día anterior. */
  known?: { day: number; text: string; nightMult?: number }[]
  /** Parte del tráfico por bloque [madrugada, día, noche]; si falta, la de BALANCE. */
  shares?: [number, number, number]
  /** Parte de las consultas que son lecturas. */
  reads: number
  /** Parte de las lecturas que se repiten (las puede responder una caché). */
  cacheable: number
  /** Parte del tráfico que es contenido estático (lo puede servir una CDN). */
  staticShare: number
  /** Los clientes suben fotos o archivos. */
  uploads: boolean
  /** Sin S3 no funciona (guarda documentos). */
  needsS3: boolean
  /** Entra al mercado: la lección. */
  unlocks: TechId[]
  /** Entra al mercado: señuelos. */
  decoys: TechId[]
  /** Evento lección: cae uno de estos, entre el día 2 y el 4. */
  events: EventId[]
  /** Eventos de repaso posibles y su probabilidad. */
  review?: { events: EventId[]; chance: number }
  /** Secuela de la sorpresa: el evento vuelve cada `every` días, y el pronóstico avisa el riesgo. */
  aftershock?: { event: EventId; every: number; warning: string }
  /** Resumen de lo aprendido. */
  lesson: string
}

export const CHAPTERS: { id: number; name: string }[] = [
  { id: 1, name: 'Lo básico' },
  { id: 2, name: 'Confiabilidad' },
]

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    chapter: 1,
    client: 'Sushi Bar Kawa',
    kind: 'Restaurante',
    emoji: '🍣',
    brief:
      'Queremos una web con nuestro menú y reservas. Calculamos unas 6 mil visitas al día, casi todas de noche. Lo más importante son las reservas: si perdemos una, perdemos al cliente.',
    budget: 8,
    pay: 100,
    visits: [5, 6, 6, 7, 6, 6, 6, 6],
    reads: 0.85,
    cacheable: 0.5,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    unlocks: ['rds'],
    decoys: ['ec2_large'],
    events: ['disco_bd'],
    lesson:
      'Una web dinámica necesita un servidor que la ejecute y una base de datos. Instalar la base en tu propio servidor es barato, pero las copias y las fallas corren por tu cuenta; con RDS, AWS hace las copias automáticas. Un servidor más grande no protege los datos.',
  },
  {
    id: 2,
    chapter: 1,
    client: 'Tienda de Ropa Pieer',
    kind: 'Tienda en línea',
    emoji: '👕',
    brief:
      'Vendemos ropa en línea: entre 8 y 10 mil visitas al día. Ojo: estos días lanzamos una campaña en redes y no sabemos cuánta gente va a llegar.',
    budget: 11,
    pay: 120,
    visits: [7, 8, 10, 11, 6, 10, 11, 10],
    known: [
      { day: 4, text: 'Feriado largo: mucha gente sale de viaje y llega la mitad de visitas.' },
    ],
    reads: 0.9,
    cacheable: 0.6,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    unlocks: ['ec2_large', 'ec2_xlarge'],
    decoys: ['rds_large'],
    events: ['campana'],
    lesson:
      'Cuando el servidor no da abasto, cambiarlo por uno más grande (escalar hacia arriba) es lo más simple. Antes, mira dónde está el cuello de botella: agrandar la base no ayuda si lo saturado es el servidor.',
  },
  {
    id: 3,
    chapter: 1,
    client: 'Estudio Fotográfico Lumen',
    kind: 'Fotografía',
    emoji: '📷',
    brief:
      'Nuestros clientes suben sus fotos para que las retoquemos. Son pocas visitas, pero cada una sube varias fotos pesadas y hay que guardarlas todas y mostrarlas al instante.',
    budget: 8,
    pay: 120,
    visits: [4, 5, 5, 6, 5, 5, 5, 5],
    reads: 0.7,
    cacheable: 0.3,
    staticShare: 0.5,
    uploads: true,
    needsS3: false,
    unlocks: ['s3'],
    decoys: ['s3_glacier'],
    events: ['disco_lleno'],
    lesson:
      'Los archivos de los usuarios van en S3, no en el disco del servidor: el almacenamiento crece sin límite y el servidor queda libre para cambiarse o multiplicarse. Glacier Flexible Retrieval es para archivar, no para mostrar fotos al instante.',
  },
  {
    id: 4,
    chapter: 1,
    client: 'Gimnasio Fuerza Andina',
    kind: 'Gimnasio',
    emoji: '🏋️',
    brief:
      'Reservas de clases en línea: unas 14 mil visitas al día, sobre todo de noche. La web no se puede caer justo cuando todos reservan: si alguien no consigue su clase, se va a otro gimnasio.',
    budget: 13,
    pay: 150,
    visits: [12, 14, 14, 16, 14, 13, 14, 14],
    known: [
      {
        day: 3,
        text: 'Semana de inscripciones: llega más gente y de noche reservan un 20 % más.',
        nightMult: 1.2,
      },
    ],
    reads: 0.8,
    cacheable: 0.1,
    staticShare: 0.1,
    uploads: false,
    needsS3: false,
    unlocks: ['alb'],
    decoys: ['cloudfront', 'elasticache'],
    events: ['falla_instancia'],
    aftershock: {
      event: 'falla_repetida',
      every: 2,
      warning: 'Desde la falla, otro servidor puede caer cualquier noche.',
    },
    lesson:
      'Un balanceador con varios servidores (escalar hacia los lados) aguanta más tráfico y sobrevive a que un servidor falle. Un solo servidor del doble de tamaño atiende lo mismo que dos, pero si falla, se cae todo.',
  },
  {
    id: 5,
    chapter: 1,
    client: 'Cine Plaza Sur',
    kind: 'Cine',
    emoji: '🎬',
    brief:
      'Casi todas las entradas se venden de noche, en pocas horas; el resto del día casi no entra nadie. El presupuesto es ajustado y a veces agregamos funciones a último minuto.',
    budget: 11,
    pay: 160,
    visits: [15, 15, 18, 15, 12, 15, 15, 15],
    known: [{ day: 2, text: 'Viernes de estreno: llega más gente que un día normal.' }],
    shares: [0.02, 0.18, 0.8],
    reads: 0.8,
    cacheable: 0.4,
    staticShare: 0.2,
    uploads: false,
    needsS3: false,
    unlocks: ['asg'],
    decoys: ['savings'],
    events: ['estreno', 'falla_instancia'],
    lesson:
      'Con tráfico que sube y baja, Auto Scaling enciende servidores solo cuando hacen falta. Savings Plans conviene para el uso estable: el descuento cubre solo lo que comprometes.',
  },
  {
    id: 6,
    chapter: 2,
    client: 'Clínica Dental Sonrisa',
    kind: 'Clínica',
    emoji: '🦷',
    brief:
      'Agenda de citas en línea. Son pocas visitas, pero no se puede caer nunca: si un paciente no puede agendar, se va con otra clínica.',
    budget: 12,
    pay: 180,
    visits: [6, 6, 7, 6, 6, 6, 6, 6],
    reads: 0.5,
    cacheable: 0.2,
    staticShare: 0.2,
    uploads: false,
    needsS3: false,
    unlocks: ['multi_az'],
    decoys: ['backup', 'replica'],
    events: ['caida_az'],
    aftershock: {
      event: 'caida_az_repetida',
      every: 2,
      warning: 'Desde la caída, una zona puede volver a quedar fuera de servicio cualquier día.',
    },
    lesson:
      'Alta disponibilidad: servidores en dos zonas detrás de un ALB y RDS Multi-AZ. Una copia de seguridad protege los datos, pero no mantiene el servicio en pie, y una réplica de lectura no reemplaza sola a la principal.',
  },
  {
    id: 7,
    chapter: 2,
    client: 'Notaría Vargas',
    kind: 'Notaría',
    emoji: '📜',
    brief:
      'Guardamos los escaneos de contratos firmados. Muchos empleados suben archivos todos los días y no se puede perder ni uno.',
    budget: 14,
    pay: 180,
    visits: [4, 4, 5, 4, 4, 4, 4, 4],
    reads: 0.6,
    cacheable: 0.3,
    staticShare: 0.2,
    uploads: true,
    needsS3: true,
    unlocks: ['versionado'],
    decoys: ['kms'],
    events: ['sobrescritura', 'borrado'],
    aftershock: {
      event: 'archivo_repetido',
      every: 2,
      warning: 'Desde el error, alguien puede volver a perder un documento cualquier día.',
    },
    review: { events: ['falla_instancia', 'caida_az', 'disco_bd'], chance: 0.4 },
    lesson:
      'El control de versiones de S3 protege contra errores humanos: sobrescribir o borrar no destruye la versión anterior. Cifrar con KMS protege la confidencialidad, no contra borrados.',
  },
  {
    id: 8,
    chapter: 2,
    client: 'Archivo Municipal',
    kind: 'Municipalidad',
    emoji: '🏛️',
    brief:
      'Digitalizamos documentos que la ley nos obliga a guardar 10 años. Casi nadie los consulta después del primer mes, pero el presupuesto es público y lo revisan con lupa.',
    budget: 15,
    pay: 200,
    visits: [3, 3, 3, 4, 3, 3, 3, 3],
    reads: 0.7,
    cacheable: 0.3,
    staticShare: 0.3,
    uploads: true,
    needsS3: true,
    unlocks: ['ciclo_vida'],
    decoys: ['s3_onezone'],
    events: ['factura_s3'],
    review: { events: ['falla_instancia', 'caida_az', 'disco_bd'], chance: 0.4 },
    lesson:
      'Las clases de S3 cuestan según qué tan seguido se lee. Las reglas de ciclo de vida mueven solas lo viejo a Glacier Flexible Retrieval, muy barato. One Zone-IA cuesta menos que Standard, pero bastante más que Glacier, y guarda en una sola zona: no conviene para documentos que la ley exige conservar.',
  },
  {
    id: 9,
    chapter: 2,
    client: 'Tienda de Ropa Pieer',
    kind: 'Tienda en línea',
    emoji: '👕',
    brief:
      '¡Volvimos y crecimos! Ahora son 24 mil visitas al día y casi todas miran el catálogo. Estamos por estrenar filtros de búsqueda nuevos.',
    budget: 20,
    pay: 250,
    visits: [22, 24, 22, 24, 20, 24, 22, 24],
    reads: 0.95,
    cacheable: 0.9,
    staticShare: 0.3,
    uploads: false,
    needsS3: false,
    unlocks: ['elasticache', 'replica'],
    decoys: [],
    events: ['consultas'],
    review: { events: ['falla_instancia', 'caida_az', 'disco_bd'], chance: 0.4 },
    lesson:
      'Para muchas lecturas: ElastiCache responde lo repetido y la réplica de lectura reparte la carga. Un servidor más grande no ayuda si el cuello de botella es la base de datos.',
  },
]

export function levelById(id: number): LevelDef {
  const level = LEVELS.find((l) => l.id === id)
  if (!level) throw new Error(`Nivel desconocido: ${id}`)
  return level
}
