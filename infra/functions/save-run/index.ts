// POST /runs: guarda una partida terminada del modo libre en la tabla de líderes. Vuelve a jugarla
// con el mismo motor del juego a partir de la semilla y las acciones; si el puntaje no coincide con
// el que informa el navegador, la rechaza. Cada jugador queda en la tabla con su mejor partida.
import { GetCommand, QueryCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb'
import { parseFreeActions, replayFreeRun } from '../../../src/engine/replay.ts'
import { db, rankingKey, TABLE } from '../shared/db.ts'
import { json, player, readBody, type HttpEvent } from '../shared/http.ts'

export async function handler(event: HttpEvent) {
  const who = player(event)
  if (!who) return json(401, { error: 'Inicia sesión para guardar tu partida.' })

  const body = readBody(event, 512_000) as
    | { seed?: unknown; actions?: unknown; score?: unknown }
    | undefined
  const actions = parseFreeActions(body?.actions)
  const seed = body?.seed
  if (typeof seed !== 'string' || seed.length > 32 || !actions || typeof body?.score !== 'number')
    return json(400, { error: 'La partida no tiene el formato esperado.' })

  // Lo único que importa es lo que calcula el motor, no lo que dice el navegador.
  const run = replayFreeRun(seed, actions).free
  if (!run || !run.over) return json(422, { error: 'La partida todavía no terminó.' })
  if (run.score !== body.score)
    return json(422, { error: 'El puntaje no coincide con la partida.' })
  if (run.score === 0) return json(200, { saved: false, reason: 'sin-puntos' })

  const best = await db.send(new GetCommand({ TableName: TABLE, Key: { pk: `USER#${who.sub}`, sk: 'BEST' } }))
  const previous = best.Item as { score: number; rankSk: string } | undefined
  if (previous && previous.score >= run.score)
    return json(200, { saved: false, reason: 'no-supera', best: previous.score, rank: await rankOf(previous.rankSk) })

  const createdAt = new Date().toISOString()
  const rankSk = rankingKey(run.score, createdAt, who.sub)
  await db.send(
    new TransactWriteCommand({
      TransactItems: [
        {
          Put: {
            TableName: TABLE,
            Item: { pk: 'RANKING', sk: rankSk, nickname: who.nickname, score: run.score, clients: run.completed, createdAt },
          },
        },
        {
          Put: {
            TableName: TABLE,
            Item: { pk: `USER#${who.sub}`, sk: 'BEST', score: run.score, clients: run.completed, rankSk, createdAt },
          },
        },
        // La partida anterior del jugador sale de la tabla: cada uno aparece una sola vez.
        ...(previous ? [{ Delete: { TableName: TABLE, Key: { pk: 'RANKING', sk: previous.rankSk } } }] : []),
      ],
    }),
  )
  return json(200, { saved: true, score: run.score, rank: await rankOf(rankSk) })
}

/** Puesto en la tabla: cuántas entradas tienen una clave menor (más puntos), más uno. */
async function rankOf(rankSk: string): Promise<number> {
  const res = await db.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'pk = :pk AND sk < :sk',
      ExpressionAttributeValues: { ':pk': 'RANKING', ':sk': rankSk },
      Select: 'COUNT',
    }),
  )
  return (res.Count ?? 0) + 1
}
