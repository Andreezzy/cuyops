// Utilidades de las Lambdas detrás de la HTTP API (eventos de API Gateway, formato 2.0).

export interface HttpEvent {
  body?: string
  isBase64Encoded?: boolean
  requestContext: {
    http: { method: string }
    authorizer?: { jwt?: { claims?: Record<string, string> } }
  }
}

export interface HttpResult {
  statusCode: number
  headers: Record<string, string>
  body: string
}

export function json(statusCode: number, data: unknown): HttpResult {
  return {
    statusCode,
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(data),
  }
}

/** Cuerpo JSON del pedido, o undefined si no se puede leer. */
export function readBody(event: HttpEvent, maxBytes: number): unknown {
  if (!event.body) return undefined
  const text = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body
  if (text.length > maxBytes) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** Jugador según el token de Cognito que ya validó el autorizador JWT de API Gateway. */
export function player(event: HttpEvent): { sub: string; nickname: string } | null {
  const claims = event.requestContext.authorizer?.jwt?.claims
  if (!claims?.sub) return null
  const nickname = (claims.nickname ?? claims.email ?? 'Jugador').trim().slice(0, 24) || 'Jugador'
  return { sub: claims.sub, nickname }
}
