export const SYNC_COLLECTIONS = [
  'books',
  'categories',
  'rooms',
  'shelves',
  'sceneObjects',
  'placements',
  'assets',
  'versions',
] as const

export type SyncCollection = (typeof SYNC_COLLECTIONS)[number]

export interface Tombstone {
  collection: SyncCollection
  id: string
  deletedAt: string
}

export interface WorkspaceRow {
  collection: SyncCollection
  item_id: string
  data: Record<string, unknown>
  updated_at: string
  deleted_at: string | null
}
