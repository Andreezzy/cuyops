// Variables de entorno de Vite. Sin ellas el juego funciona igual, como invitado.
interface ImportMetaEnv {
  /** Dominio de la pantalla de inicio de sesión de Cognito (https://….amazoncognito.com). */
  readonly VITE_AUTH_DOMAIN?: string
  /** App client público de Cognito. */
  readonly VITE_AUTH_CLIENT_ID?: string
  /** URL base de la HTTP API (tabla de líderes y campaña en la nube). */
  readonly VITE_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
