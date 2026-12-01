export type ID = string
export type ISODate = string

export type ReadingStatus = 'unread' | 'reading' | 'finished' | 'paused'
export type AssetKind = 'cover' | 'photo' | 'thumbnail' | 'sticker' | 'background' | 'material'
export type SceneObjectKind = 'furniture' | 'plant' | 'light' | 'decor' | 'sticker'
export type VersionKind = 'auto' | 'manual'

export interface ReadingRecord {
  id: ID
  date: ISODate
  progress: number
  note: string
}

export interface Transform {
  x: number
  y: number
  z: number
}

export interface Book {
  id: ID
  title: string
  name?: string
  description?: string
  originalAssetId?: ID | null
  thumbnailAssetId?: ID | null
  spineText?: string
  spineColor?: string
  thickness?: number
  tilt?: number
  uploadedAt?: ISODate
  author: string | null
  coverAssetId: ID | null
  isbn: string | null
  categoryId: ID | null
  status: ReadingStatus
  progress: number
  rating: number
  note: string
  tags: string[]
  records: ReadingRecord[]
  featured: boolean
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Category {
  id: ID
  name: string
  description: string
  color: string
  icon: string
  order: number
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Room {
  id: ID
  name: string
  width: number
  depth: number
  height: number
  wallColor: string
  floorColor: string
  ceilingColor: string
  lightPreset: string
  createdAt: ISODate
  updatedAt: ISODate
}

export interface ShelfLevel {
  id: ID
  name: string
  categoryId: ID | null
  stylePreset: string
  height: number
  gap?: number
  color?: string | null
  backgroundAssetId?: ID | null
}

export interface Shelf {
  id: ID
  roomId: ID
  name: string
  position: Transform
  rotation: Transform
  scale: Transform
  levels: ShelfLevel[]
  color: string
  material: string
  visible: boolean
  locked: boolean
  layer: number
  createdAt: ISODate
  updatedAt: ISODate
}

export interface SceneObject {
  id: ID
  roomId: ID
  kind: SceneObjectKind
  name: string
  assetId: ID | null
  position: Transform
  rotation: Transform
  scale: Transform
  size?: { width: number; height: number }
  flipX?: boolean
  flipY?: boolean
  color: string
  material: string
  visible: boolean
  locked: boolean
  layer: number
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Placement {
  id: ID
  bookId: ID
  roomId: ID
  shelfId: ID | null
  levelId: ID | null
  objectId: ID | null
  order?: number
  position: Transform
  rotation: Transform
  scale: Transform
  createdAt: ISODate
  updatedAt: ISODate
}

export interface Asset {
  id: ID
  name: string
  kind: AssetKind
  mimeType: string
  size: number
  storagePath: string
  thumbnailPath: string | null
  favorite: boolean
  category: string
  createdAt: ISODate
  updatedAt: ISODate
}

export interface LibrarySnapshot {
  books: Book[]
  categories: Category[]
  rooms: Room[]
  shelves: Shelf[]
  sceneObjects: SceneObject[]
  placements: Placement[]
  assets: Asset[]
  studioBackgroundAssetId: ID | null
}

export interface SceneVersion {
  id: ID
  roomId: ID
  label: string
  kind: VersionKind
  snapshot: LibrarySnapshot
  createdAt: ISODate
}
