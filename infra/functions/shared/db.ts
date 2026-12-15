// Cliente de DynamoDB compartido. Una sola tabla con clave de partición `pk` y de orden `sk`.
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb'

export const TABLE = process.env.TABLE_NAME ?? ''
export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}))

/** Clave de orden del ranking: los puntajes más altos primero; en empate, el más antiguo. */
export function rankingKey(score: number, createdAt: string, sub: string): string {
  return `${String(999_999_999 - score).padStart(9, '0')}#${createdAt}#${sub}`
}
