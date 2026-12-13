// Consejos del tutorial: el cuy explica cada concepto la primera vez que aparece en la partida.

export type TipId =
  | 'tablero'
  | 'contrato'
  | 'vista_previa'
  | 'desplegar'
  | 'simulacion'
  | 'evento'
  | 'aviso'
  | 'escalar'
  | 'segundo_despliegue'
  | 'tipo_ec2'
  | 'revision'
  | 'tienda'
  | 'equipo'
  | 'deuda'
  | 'jefe'

export interface TipDef {
  id: TipId
  title: string
  text: string
  /** Selector CSS de la parte de la pantalla que se resalta. */
  target?: string
  /** Dónde va el globo, para no tapar lo que explica. */
  at: 'left' | 'right' | 'bottom'
}

/**
 * Semilla y mazo de la partida del tutorial: el primer cliente trae un DROP TABLE el día 3 (CloudWatch
 * lo avisa; sin PITR te golpea y la revisión enseña la defensa) y un phishing el día 5 (MFA en IAM).
 */
export const TUTORIAL_SEED = 'TUTO0'
export const TUTORIAL_DECK = 'corporativo'

export const TIPS: TipDef[] = [
  {
    id: 'tablero',
    title: 'Tablero de guardia',
    text: 'Eres la persona de guardia de una consultora. Elige un cliente: cada contrato dura 6 días y tienes que ganar su meta en ese tiempo. «Tu mazo puede» indica que ya tienes las cartas que pide.',
    target: '.offers',
    at: 'right',
  },
  {
    id: 'contrato',
    title: 'Arma la arquitectura',
    text: 'Cada fila es una capa. Cómputo y Datos son obligatorias: sin ellas no hay servicio. La Entrada (balanceador, API o CDN) es opcional, pero reparte y protege el tráfico. Haz clic en las cartas de tu mano para colocarlas: hasta 4 por despliegue, y se quedan puestas.',
    target: '.board',
    at: 'left',
  },
  {
    id: 'vista_previa',
    title: 'El pronóstico',
    text: 'La vista previa calcula el próximo día. Si la capacidad no alcanza la demanda, pierdes solicitudes y pagas multa. La Satisfacción multiplica lo que cobras: sube con pilares de Well-Architected, combos reales y requisitos cumplidos.',
    target: '.side-panel',
    at: 'left',
  },
  {
    id: 'desplegar',
    title: 'Despliega',
    text: 'Cuando estés listo, despliega: se simulan 2 días. Son 3 despliegues por contrato, y en los siguientes podrás sumar más cartas.',
    target: '.btn-deploy',
    at: 'left',
  },
  {
    id: 'simulacion',
    title: 'Así se calcula un día',
    text: 'Ganancia = atendidas × pago × Satisfacción − costos − multas. Los paquetes muestran el tráfico: verde son lecturas, azul escrituras y rojo bots. Abajo, el cuy explica qué pasó y por qué.',
    target: '.sim-card',
    at: 'left',
  },
  {
    id: 'evento',
    title: '¡Un evento sorpresa!',
    text: 'Cada evento tiene una defensa real de AWS: por ejemplo, un backup con PITR contra un DROP TABLE. Si la configuraste, te salva; si no, te golpea. Cada evento indica a qué dominio del examen Cloud Practitioner pertenece.',
    target: '.incident-banner',
    at: 'left',
  },
  {
    id: 'aviso',
    title: 'Un aviso en el pronóstico',
    text: 'El ⚠ es un evento que viene. Lo ves porque CloudWatch (problemas operativos) o GuardDuty (amenazas de seguridad) está en tu tablero. Pasa el mouse encima para ver cuál es y prepara su defensa.',
    target: '.daychart',
    at: 'left',
  },
  {
    id: 'tipo_ec2',
    title: 'Configura tu EC2',
    text: 'Antes de colocar una EC2 eliges su tipo: t es barata con poca carga, pero si un día atiende mucho paga créditos de CPU extra; m es de uso general. Los tipos potentes (c, r, i, g) y las opciones Spot y Multi-AZ se desbloquean en la tienda y luego aparecen aquí.',
    target: '.place-panel',
    at: 'left',
  },
  {
    id: 'segundo_despliegue',
    title: 'Segundo despliegue',
    text: 'Lo que pusiste sigue en el tablero y robaste cartas nuevas. Suma lo que falte: más capacidad, una cola SQS para absorber picos o IAM y CloudWatch, que suben la Satisfacción.',
    target: '.hand',
    at: 'left',
  },
  {
    id: 'escalar',
    title: 'Escalar el SLA',
    text: 'Puedes escalar el SLA: los días 3 a 6 el cliente paga ×1,5, pero cada solicitud perdida cuesta el triple. Conviene solo si te sobra capacidad.',
    target: '.btn-sla',
    at: 'left',
  },
  {
    id: 'revision',
    title: 'Revisión del contrato',
    text: 'Si llegaste a la meta, cobras un bono. Si no, gastas tu presupuesto de errores (el corazón de arriba): sin corazones, la partida termina. La caja es la plata de la empresa; si queda negativa, quiebras.',
    target: '.review-head',
    at: 'bottom',
  },
  {
    id: 'tienda',
    title: 'La tienda',
    text: 'Compra servicios nuevos, configuraciones (se aplican a una carta y quedan para siempre) e integrantes del Equipo, que cambian las reglas. Arriba ves al jefe del acto: prepárate para él.',
    target: '.shop-items',
    at: 'bottom',
  },
  {
    id: 'equipo',
    title: 'Tu Equipo',
    text: 'Tu Equipo aparece en la barra de arriba. Pasa el mouse sobre cada retrato para recordar su poder. Puedes tener hasta 5 integrantes.',
    target: '.team-bar',
    at: 'left',
  },
  {
    id: 'deuda',
    title: 'Deuda técnica',
    text: 'Los atajos del contrato anterior dejaron una carta de deuda. Mientras esté en tu mano resta Satisfacción. Haz clic en ella para refactorizarla (cuesta $ y un cupo) o desmantélala en la tienda.',
    target: '.hand',
    at: 'left',
  },
  {
    id: 'jefe',
    title: '¡Llegó el jefe!',
    text: 'El jefe del acto cambia una regla del juego. Lee su recuadro: ahí dice qué lo contrarresta. Si lo superas, pasas al siguiente acto.',
    target: '.boss-box',
    at: 'right',
  },
]
