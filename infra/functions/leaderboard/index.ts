// GET /leaderboard: los mejores puntajes del modo libre (público, solo lectura).
import { QueryCommand } from '@aws-sdk/lib-dynamodb'
import { db, TABLE } from '../shared/db.ts'
import { json } from '../shared/http.ts'

export async function handler() {
  const res = await db.send(
    new QueryCommand({
      TableName: TABLE,
      KeyConditionExpression: 'pk = :pk',
      ExpressionAttributeValues: { ':pk': 'RANKING' },
      Limit: 20,
    }),
  )
  const rows = (res.Items ?? []).map((item, i) => ({
    rank: i + 1,
    nickname: String(item.nickname),
    score: Number(item.score),
    clients: Number(item.clients),
  }))
  return json(200, { rows })
}
