export type RoomSelection =
  | { kind: 'room' }
  | { kind: 'shelf'; id: string; levelId?: string }
  | { kind: 'object'; id: string }
  | { kind: 'placement'; id: string }

export type TransformMode = 'translate' | 'rotate' | 'scale'

export function isSameSelection(a: RoomSelection | null, b: RoomSelection | null): boolean {
  if (!a || !b || a.kind !== b.kind) {
    return false
  }
  if (a.kind === 'room') {
    return true
  }
  if (a.kind === 'shelf' && b.kind === 'shelf') {
    return a.id === b.id && a.levelId === b.levelId
  }
  if (a.kind === 'object' && b.kind === 'object') {
    return a.id === b.id
  }
  if (a.kind === 'placement' && b.kind === 'placement') {
    return a.id === b.id
  }
  return false
}
