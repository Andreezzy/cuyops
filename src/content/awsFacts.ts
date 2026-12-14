// Ficha de AWS de cada servicio para el reverso de la carta y el Libro: cómo cobra, quién se encarga
// de qué (modelo de responsabilidad compartida) y un dato real. Describe el servicio, no en qué
// cliente conviene, para no adelantar los señuelos.
import type { ExamDomain, ServiceId } from '../engine/types.ts'

export interface AwsFacts {
  /** Cómo lo cobra AWS (sin precios: los del juego son relativos). */
  billing: string
  /** De qué se encarga AWS. */
  aws: string[]
  /** De qué te encargas tú. */
  you: string[]
  /** Un dato real del servicio. */
  fact: string
  domain: ExamDomain
}

export const AWS_FACTS: Record<ServiceId, AwsFacts> = {
  ec2: {
    billing:
      'Por el tiempo que la instancia está encendida (por segundo, con un mínimo de 60, en la mayoría de los sistemas operativos), más su disco y los datos que salen a internet.',
    aws: ['El hardware y la red del centro de datos', 'La virtualización'],
    you: [
      'El sistema operativo y sus parches',
      'Tu aplicación y lo que instales',
      'El firewall (grupos de seguridad)',
    ],
    fact: 'Puedes cambiar el tamaño de una instancia detenida, por ejemplo de large a xlarge.',
    domain: 'tecnologia',
  },
  rds: {
    billing: 'Por hora encendida según el tamaño, más el almacenamiento.',
    aws: ['Instalar y parchar el motor de base de datos', 'Las copias automáticas', 'El hardware'],
    you: [
      'El diseño de las tablas y las consultas',
      'Los usuarios y sus permisos',
      'Elegir el tamaño',
    ],
    fact: 'Motores disponibles: MySQL, PostgreSQL, MariaDB, Oracle, SQL Server y Db2, además de Aurora.',
    domain: 'tecnologia',
  },
  s3: {
    billing:
      'Por gigabyte guardado al mes, por solicitudes (subir y leer) y por los datos que salen a internet.',
    aws: [
      'Guardar copias en varias zonas (11 nueves de durabilidad)',
      'Escalar sin límite de espacio',
    ],
    you: [
      'Quién puede leer cada bucket',
      'Elegir el tipo de cifrado (ya cifra por defecto)',
      'Activar versiones o ciclo de vida',
    ],
    fact: 'Un objeto puede pesar hasta 50 TB, y un bucket no tiene límite de objetos.',
    domain: 'tecnologia',
  },
  alb: {
    billing: 'Por hora encendido y por la capacidad que usa según el tráfico que procesa.',
    aws: ['Escalar el propio balanceador', 'Mantenerlo en varias zonas'],
    you: ['Las reglas y los servidores de destino', 'Los health checks', 'El certificado HTTPS'],
    fact: 'Trabaja en la capa 7 (HTTP): puede enviar cada solicitud a un destino distinto según la ruta o el dominio.',
    domain: 'tecnologia',
  },
  cloudfront: {
    billing:
      'Por uso (datos entregados y solicitudes, según la región) o con un plan mensual de tarifa fija.',
    aws: ['La red de ubicaciones de borde en todo el mundo', 'La protección básica contra DDoS'],
    you: ['Qué se guarda en caché y cuánto tiempo', 'De dónde saca el contenido (el origen)'],
    fact: 'Incluye AWS Shield Standard, que protege contra los ataques DDoS más comunes sin costo extra.',
    domain: 'tecnologia',
  },
  elasticache: {
    billing: 'Por hora según el tamaño de los nodos (o por uso, en su versión serverless).',
    aws: [
      'Instalar y parchar el motor (Valkey, Redis OSS o Memcached)',
      'Reemplazar los nodos que fallan',
    ],
    you: ['Qué guardar en la caché y cuándo vence', 'Mantenerla al día con la base de datos'],
    fact: 'Guarda los datos en memoria y responde en menos de un milisegundo.',
    domain: 'tecnologia',
  },
  backup: {
    billing:
      'Por gigabyte de copias guardadas al mes y, según el servicio, por gigabyte restaurado.',
    aws: ['Ejecutar las copias según tu plan', 'Guardarlas el tiempo que definas'],
    you: [
      'Definir el plan: qué, cada cuánto y por cuánto tiempo',
      'Probar que las copias se restauran',
    ],
    fact: 'Centraliza las copias de EC2, EBS, RDS, DynamoDB, EFS, S3 y otros servicios en un solo lugar.',
    domain: 'tecnologia',
  },
  kms: {
    billing: 'Por cada clave al mes y por cada solicitud de cifrado o descifrado.',
    aws: ['Proteger las claves en módulos de hardware seguros (HSM)', 'Rotarlas si lo activas'],
    you: ['Quién puede usar cada clave', 'Qué datos cifrar'],
    fact: 'Las claves de KMS nunca salen del servicio sin cifrar.',
    domain: 'seguridad',
  },
  savings: {
    billing:
      'Te comprometes a gastar un monto fijo por hora durante 1 o 3 años; a cambio, ese gasto tiene descuento (hasta 72 %).',
    aws: ['Aplicar el descuento solo, cada hora, a tu uso'],
    you: [
      'Elegir el monto del compromiso',
      'Pagarlo aunque uses menos; lo que pase de él va a precio normal',
    ],
    fact: 'Compute Savings Plans también descuenta Fargate y Lambda, no solo EC2.',
    domain: 'facturacion',
  },
}
