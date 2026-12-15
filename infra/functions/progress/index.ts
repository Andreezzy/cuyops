// GET y PUT /progress: la campaña del jugador guardada en la nube, para seguirla en otro dispositivo.
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb'
import { db, TABLE } from '../shared/db.ts'
import { json, player, readBody, type HttpEvent } from '../shared/http.ts'

export async function handler(event: HttpEvent) {
  const who = player(event)
  if (!who) return json(401, { error: 'Inicia sesión para guardar tu campaña.' })
  const key = { pk: `USER#${who.sub}`, sk: 'CAMPAIGN' }

  if (event.requestContext.http.method === 'GET') {
    const res = await db.send(new GetCommand({ TableName: TABLE, Key: key }))
    if (!res.Item) return json(404, { error: 'No hay campaña guardada.' })
    return json(200, { campaign: JSON.parse(String(res.Item.data)), updatedAt: res.Item.updatedAt })
  }

  const body = readBody(event, 350_000) as { campaign?: unknown } | undefined
  const campaign = body?.campaign
  if (typeof campaign !== 'object' || campaign === null || !('stars' in campaign))
    return json(400, { error: 'La campaña no tiene el formato esperado.' })
  const updatedAt = new Date().toISOString()
  await db.send(
    new PutCommand({ TableName: TABLE, Item: { ...key, data: JSON.stringify(campaign), updatedAt } }),
  )
  return json(200, { saved: true, updatedAt })
}
