import type { Api } from './api'

export interface Position {
  x: number
  y: number
  facing?: number | null
}
interface Doc {
  pieces: Array<{
    name: string
    choreographies: Array<{
      id: string
      name: string
      movements: Array<{ athleteId: string; positions: Position[] }>
    }>
  }>
}

/** Positions of an athlete in a choreography (by piece and choreography name), from the server. */
export async function positionsOf(
  api: Api,
  projectId: string,
  piece: string,
  choreography: string,
  athleteId: string,
): Promise<Position[] | null> {
  const doc = await api.get<Doc>(`/projects/${projectId}/document`)
  const c = doc.pieces
    .find((p) => p.name === piece)
    ?.choreographies.find((x) => x.name === choreography)
  return c?.movements.find((m) => m.athleteId === athleteId)?.positions ?? null
}
