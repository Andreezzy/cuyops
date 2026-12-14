// Eventos sorpresa. Cada uno trae su lección real de AWS y el dominio del examen CLF-C02.
import type { EventId, ExamDomain } from '../engine/types.ts'

export interface EventDef {
  id: EventId
  name: string
  /** Qué pasó, contado como lo vive el cliente. */
  text: string
  /** Qué enseña. Se muestra en el reporte del día y al terminar el nivel. */
  lesson: string
  domain: ExamDomain
  /** Multiplica el tráfico de la noche. */
  nightMult?: number
  /** Multiplica las consultas a la base por visita. */
  queryMult?: number
  /** Qué parte del evento exagera el juego y cómo es en AWS real. */
  fiction?: string
}

export const EVENTS: Record<EventId, EventDef> = {
  disco_bd: {
    id: 'disco_bd',
    name: 'Falló el disco de la base',
    text: 'Se dañó el disco donde vivía la base de datos.',
    lesson:
      'Con la base instalada en tu propio servidor, las copias y las fallas corren por tu cuenta. RDS es una base administrada: AWS hace copias automáticas y puede restaurarla a un punto en el tiempo. Es el modelo de responsabilidad compartida.',
    domain: 'seguridad',
  },
  campana: {
    id: 'campana',
    name: 'La campaña explotó',
    text: 'La campaña en redes funcionó: esta noche llegó 2,5 veces el tráfico normal.',
    lesson:
      'Escalar hacia arriba (vertical) es cambiar a un servidor más grande. Es simple, pero tiene un tope y sigue siendo un solo servidor.',
    domain: 'conceptos',
    nightMult: 2.5,
  },
  disco_lleno: {
    id: 'disco_lleno',
    name: 'Disco lleno',
    text: 'Las fotos que suben los clientes llenaron el disco de la EC2: la web ya no puede guardar nada nuevo.',
    lesson:
      'S3 guarda objetos sin límite práctico y fuera del servidor. Separar el almacenamiento del cómputo permite cambiar o sumar servidores sin perder archivos.',
    domain: 'tecnologia',
  },
  falla_instancia: {
    id: 'falla_instancia',
    name: 'Falló un servidor',
    text: 'Esta noche falló el hardware bajo una de tus EC2 y el servidor se apagó.',
    lesson:
      'Las instancias pueden fallar. Con un balanceador y más de un servidor, el ALB deja de enviar tráfico al que no responde (health checks) y la web sigue en pie.',
    domain: 'conceptos',
  },
  falla_repetida: {
    id: 'falla_repetida',
    name: 'Volvió a fallar un servidor',
    text: 'Otra noche, otra falla de hardware: se apagó una de tus EC2.',
    lesson:
      'Diseña contando con que algo va a fallar. Si la web depende de un solo servidor, cada falla la tira; con un ALB y al menos dos servidores que aguanten el tráfico, una falla ni se nota.',
    domain: 'conceptos',
    fiction:
      'En AWS real, las fallas de hardware son poco comunes y una EC2 compatible se recupera sola en otro equipo (recuperación automática), con un corte mientras reinicia. Aquí se repiten para que la lección se note.',
  },
  influencer: {
    id: 'influencer',
    name: 'Lo recomendó una influencer',
    text: 'Una influencer recomendó al cliente: esta noche llegó 2,5 veces el tráfico normal.',
    lesson:
      'Escalar hacia los lados (horizontal) suma servidores detrás de un balanceador: aguanta más tráfico y además tolera que uno falle.',
    domain: 'conceptos',
    nightMult: 2.5,
  },
  estreno: {
    id: 'estreno',
    name: 'Función extra',
    text: 'El cine agregó una función de estreno a último minuto: esta noche llegó 1,5 veces el tráfico normal.',
    lesson:
      'La elasticidad es una ventaja clave de la nube: Auto Scaling enciende servidores cuando hacen falta y los apaga después, así no pagas capacidad ociosa.',
    domain: 'conceptos',
    nightMult: 1.5,
  },
  caida_az: {
    id: 'caida_az',
    name: 'Se cayó una zona',
    text: 'Una zona de disponibilidad de la región quedó fuera de servicio todo el día.',
    lesson:
      'Una región tiene varias zonas aisladas entre sí. Con servidores en dos zonas detrás de un ALB y RDS Multi-AZ, la app sigue en pie si una cae. Una copia de seguridad no basta: restaurar toma tiempo.',
    domain: 'tecnologia',
  },
  caida_az_repetida: {
    id: 'caida_az_repetida',
    name: 'Volvió a caer una zona',
    text: 'Otra vez, una zona de disponibilidad quedó fuera de servicio todo el día.',
    lesson:
      'Diseña contando con que una zona entera puede fallar: servidores en dos zonas detrás de un ALB y la base con Multi-AZ, para que la caída de una ni se note.',
    domain: 'tecnologia',
    fiction:
      'En AWS real, que se caiga una zona de disponibilidad completa es muy raro: cada zona tiene energía y refrigeración independientes. Aquí se repite para que la lección se note.',
  },
  sobrescritura: {
    id: 'sobrescritura',
    name: 'Contrato sobrescrito',
    text: 'Alguien subió otro archivo con el mismo nombre y reemplazó un contrato firmado.',
    lesson:
      'Con el control de versiones, S3 guarda cada versión de un objeto y puedes recuperar la anterior.',
    domain: 'seguridad',
  },
  borrado: {
    id: 'borrado',
    name: 'Carpeta borrada',
    text: 'Un empleado borró por error una carpeta entera de documentos.',
    lesson:
      'Con versiones, borrar en S3 solo agrega un marcador de eliminación: la versión anterior sigue guardada y se puede recuperar.',
    domain: 'seguridad',
  },
  archivo_repetido: {
    id: 'archivo_repetido',
    name: 'Otro documento perdido',
    text: 'Otra vez alguien sobrescribió o borró un documento por error.',
    lesson:
      'Los errores humanos se repiten: no basta con pedir cuidado. Con el control de versiones, S3 guarda cada versión de un objeto y cualquier sobrescritura o borrado se puede deshacer.',
    domain: 'seguridad',
  },
  factura_s3: {
    id: 'factura_s3',
    name: 'La factura de S3 se disparó',
    text: 'Ya son años de documentos guardados y la factura de almacenamiento de S3 se disparó.',
    lesson:
      'Cada clase de almacenamiento cuesta distinto según qué tan seguido se lee. Una regla de ciclo de vida mueve sola lo que nadie lee a Glacier, mucho más barato.',
    domain: 'facturacion',
  },
  consultas: {
    id: 'consultas',
    name: 'Filtros nuevos',
    text: 'La tienda estrenó filtros en el catálogo: cada visita hace ahora tres veces más consultas a la base de datos.',
    lesson:
      'Con muchas lecturas, una caché (ElastiCache) responde las consultas repetidas y una réplica de lectura reparte las lecturas. Agrandar la base sola tiene un tope.',
    domain: 'tecnologia',
    queryMult: 3,
  },
}

export const DOMAIN_INFO: Record<ExamDomain, string> = {
  conceptos: 'Conceptos de la nube',
  seguridad: 'Seguridad y cumplimiento',
  tecnologia: 'Tecnología y servicios',
  facturacion: 'Facturación y costos',
}
