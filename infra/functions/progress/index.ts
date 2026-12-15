// GET y PUT /progress: lo guardado del jugador en la nube (la campaña, la partida libre en curso y
// su récord), para seguir en otro dispositivo. Un solo ítem por jugador.
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import { db, TABLE } from '../shared/db.ts'
import { json, player, readBody, type HttpEvent } from '../shared/http.ts'

const isObjectOrNull = (x: unknown) => x === null || (typeof x === 'object' && !Array.isArray(x))

export async function handler(event: HttpEvent) {
  const who = player(event)
  if (!who) return json(401, { error: 'Inicia sesión para guardar tu avance.' })
  const pk = `USER#${who.sub}`

  if (event.requestContext.http.method === 'GET') {
    const res = await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk: 'SAVE' } }))
    if (res.Item) return json(200, { save: JSON.parse(String(res.Item.data)), updatedAt: res.Item.updatedAt })
    // Formato anterior: solo la campaña.
    const old = await db.send(new GetCommand({ TableName: TABLE, Key: { pk, sk: 'CAMPAIGN' } }))
    if (old.Item)
      return json(200, {
        save: { campaign: JSON.parse(String(old.Item.data)), free: null, freeBest: null },
        updatedAt: old.Item.updatedAt,
      })
    return json(404, { error: 'No hay nada guardado.' })
  }

  const body = readBody(event, 380_000) as { save?: Record<string, unknown> } | undefined
  const save = body?.save
  if (
    typeof save !== 'object' ||
    save === null ||
    !isObjectOrNull(save.campaign) ||
    !isObjectOrNull(save.free) ||
    !isObjectOrNull(save.freeBest)
  )
    return json(400, { error: 'Lo guardado no tiene el formato esperado.' })
  const data = JSON.stringify({ campaign: save.campaign, free: save.free, freeBest: save.freeBest })
  const updatedAt = new Date().toISOString()
  await db.send(new PutCommand({ TableName: TABLE, Item: { pk, sk: 'SAVE', data, updatedAt } }))
  return json(200, { saved: true, updatedAt })
}
