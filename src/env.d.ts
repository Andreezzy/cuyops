// Variables de entorno de Vite. Sin ellas el juego funciona igual, como invitado.
interface ImportMetaEnv {
  /** Dominio de la pantalla de inicio de sesión de Cognito (https://….amazoncognito.com). */
  readonly VITE_AUTH_DOMAIN?: string
  /** App client público de Cognito. */
  readonly VITE_AUTH_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
