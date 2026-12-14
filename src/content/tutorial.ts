// Consejos del tutorial: el cuy explica cada concepto la primera vez que aparece.

export type TipId =
  'mapa' | 'encargo' | 'catalogo' | 'pronostico' | 'correr' | 'reporte' | 'mercado' | 'sorpresa'

export interface TipDef {
  id: TipId
  title: string
  text: string
  /** Selector CSS de la parte de la pantalla que se resalta. */
  target?: string
  /** Dónde va el globo, para no tapar lo que explica. */
  at: 'left' | 'right' | 'bottom'
}

export const TIPS: TipDef[] = [
  {
    id: 'mapa',
    title: 'Tus clientes',
    text: 'Trabajas en CuyOps, una consultora de arquitecturas en AWS. Cada cliente es un caso distinto. Empieza por el primero.',
    target: '.level-tile.is-current',
    at: 'right',
  },
  {
    id: 'encargo',
    title: 'El encargo',
    text: 'El cliente cuenta lo que necesita con sus palabras, no con nombres de servicios. Fíjate en su presupuesto diario: si la factura lo pasa, el día no cuenta completo.',
    target: '.brief-quote',
    at: 'bottom',
  },
  {
    id: 'catalogo',
    title: 'Arma la arquitectura',
    text: 'Este es tu catálogo: lo que ya sabes usar. Una web necesita un servidor que la ejecute y una base de datos. Por ahora solo conoces EC2: puedes poner un servidor para la web y otro con la opción «Base de datos propia».',
    target: '.catalog',
    at: 'left',
  },
  {
    id: 'pronostico',
    title: 'Compara antes de correr',
    text: 'El pronóstico dice cuántas visitas por hora llegan en el pico, y cada carta dice cuántas atiende. Abajo ves cuánto cuesta tu arquitectura frente al presupuesto.',
    target: '.forecast',
    at: 'right',
  },
  {
    id: 'correr',
    title: 'Un día a la vez',
    text: 'Cuando estés listo, corre el día. Verde suma 20 %, amarillo 13 % y rojo resta 10 %. Después de cada día puedes cambiar lo que quieras.',
    target: '.btn-run',
    at: 'right',
  },
  {
    id: 'reporte',
    title: 'El reporte',
    text: 'Cada barra es un momento del día: lo que llegó y lo que atendiste. El uso de CPU y de la base de datos te dice qué estuvo justo, como las métricas de CloudWatch.',
    target: '.report-blocks',
    at: 'left',
  },
  {
    id: 'mercado',
    title: 'El mercado',
    text: 'Cada cliente trae novedades al mercado, pero no todo lo nuevo sirve para su caso. Lee qué hace cada servicio antes de aprenderlo: el dinero no sobra.',
    target: '.market',
    at: 'left',
  },
  {
    id: 'sorpresa',
    title: '¡Una sorpresa!',
    text: 'Cada cliente tiene un imprevisto entre el día 2 y el 4. Si tu arquitectura ya estaba preparada, no te afecta: así se consiguen las 3 estrellas.',
    target: '.report-event',
    at: 'left',
  },
]
