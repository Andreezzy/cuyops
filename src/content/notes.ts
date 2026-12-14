// Explicaciones breves del reporte del día.
import type { NoteCode } from '../engine/types.ts'

export const NOTES: Record<NoteCode, { text: string; tone: 'bien' | 'mal' | 'info' }> = {
  rds_restauro: {
    text: 'RDS guarda la base en almacenamiento replicado y hace copias automáticas: no se perdió ninguna reserva. (Con Multi-AZ, además, no habría ni un minuto de caída).',
    tone: 'bien',
  },
  backup_restauro: {
    text: 'AWS Backup recuperó la copia de anoche, pero se perdió lo que entró hoy.',
    tone: 'info',
  },
  bd_sobrante: {
    text: 'La EC2 con base de datos propia sigue encendida sin usarse: RDS ya atiende las consultas. Puedes quitarla.',
    tone: 'info',
  },
  falta_ec2: { text: 'No hay ningún servidor (EC2) que ejecute la web.', tone: 'mal' },
  falta_rds: { text: 'No hay base de datos donde guardar la información.', tone: 'mal' },
  falta_s3: {
    text: 'Los archivos no tienen dónde guardarse: falta almacenamiento de objetos.',
    tone: 'mal',
  },
  sin_alb: {
    text: 'Sin balanceador, todo el tráfico va a un solo servidor: los demás quedan encendidos sin recibir visitas.',
    tone: 'mal',
  },
  cuello_computo: {
    text: 'Los servidores no dieron abasto: el cuello de botella fue el cómputo.',
    tone: 'mal',
  },
  cuello_bd: {
    text: 'La base de datos no dio abasto: el cuello de botella fueron las consultas.',
    tone: 'mal',
  },
  sobre_presupuesto: { text: 'La factura del día pasó el presupuesto del cliente.', tone: 'mal' },
  asg_escalo: {
    text: 'Auto Scaling encendió servidores en el pico y los apagó después.',
    tone: 'bien',
  },
  ocioso: {
    text: 'Gran parte del día los servidores estuvieron casi sin uso: pagaste capacidad ociosa.',
    tone: 'info',
  },
  cf_poco: {
    text: 'CloudFront ayuda poco aquí: solo guarda en caché estilos e imágenes, y casi todo lo que pide esta web cambia en cada visita.',
    tone: 'info',
  },
  cache_sin_uso: {
    text: 'Hoy la base aguantaba sin ElastiCache: la caché queda de reserva para los días con más consultas.',
    tone: 'info',
  },
  cache_salvo: {
    text: 'ElastiCache salvó el día: sin la caché, la base de datos no habría dado abasto.',
    tone: 'bien',
  },
  muy_sobre_presupuesto: {
    text: 'La factura pasó el presupuesto en más de un 30 %: el cliente no lo acepta y el día cuenta como malo.',
    tone: 'mal',
  },
  datos_perdidos: {
    text: 'Se perdieron datos del cliente: el día cuenta como malo aunque la web haya atendido visitas.',
    tone: 'mal',
  },
  bd_danada: {
    text: 'El disco de la base se dañó y no había copias: se perdieron los datos. Reemplaza el servidor (la base vuelve, pero vacía) o cambia a RDS; mientras tanto la web no funciona.',
    tone: 'mal',
  },
  backup_sin_versiones: {
    text: 'AWS Backup puede respaldar S3, pero exige tener activado el control de versiones del bucket.',
    tone: 'info',
  },
  backup_no_disp: {
    text: 'AWS Backup tenía copias, pero restaurar toma horas: una copia protege los datos, no mantiene la web en pie.',
    tone: 'info',
  },
  replica_no_failover: {
    text: 'La réplica de lectura siguió respondiendo lecturas, pero no reemplaza sola a la base principal: las escrituras fallaron.',
    tone: 'info',
  },
  multi_az_ok: { text: 'RDS Multi-AZ cambió sola a la copia de la otra zona.', tone: 'bien' },
  alb_salvo: {
    text: 'El ALB dejó de enviar tráfico al servidor caído y los demás siguieron atendiendo.',
    tone: 'bien',
  },
  asg_reemplazo: { text: 'Auto Scaling reemplazó al servidor caído en minutos.', tone: 'bien' },
  kms_sin_efecto: {
    text: 'KMS cifra los datos: mejora la seguridad, pero no cambia la capacidad ni la disponibilidad.',
    tone: 'info',
  },
  savings_variable: {
    text: 'Savings Plans descuenta solo el gasto mínimo por hora que comprometes: con uso que sube y baja, rinde poco.',
    tone: 'info',
  },
  glacier_fotos: {
    text: 'Las fotos están en Glacier: recuperarlas tarda horas y muchos clientes no pudieron verlas.',
    tone: 'mal',
  },
  disco_lleno: {
    text: 'El disco del servidor sigue lleno: no se pueden guardar archivos nuevos.',
    tone: 'mal',
  },
  zona_caida: { text: 'Lo que estaba solo en la zona caída quedó fuera de servicio.', tone: 'mal' },
  onezone_caida: {
    text: 'S3 One Zone-IA guarda en una sola zona: con la zona caída, los archivos no se pudieron leer.',
    tone: 'mal',
  },
  versionado_ok: {
    text: 'El control de versiones recuperó la versión anterior en segundos.',
    tone: 'bien',
  },
  ciclo_vida_ok: {
    text: 'La regla de ciclo de vida movió los documentos viejos a Glacier.',
    tone: 'bien',
  },
}
