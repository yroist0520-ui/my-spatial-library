import { createId } from './id'
import type {
  Asset,
  Book,
  Category,
  Placement,
  ReadingRecord,
  Room,
  SceneObject,
  SceneObjectKind,
  SceneVersion,
  Shelf,
  ShelfLevel,
  Transform,
  VersionKind,
} from './types'

export function createBook(input: Partial<Book> & Pick<Book, 'title'>): Book {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    title: input.title,
    name: input.name ?? input.title,
    description: input.description ?? input.note ?? '',
    originalAssetId: input.originalAssetId ?? input.coverAssetId ?? null,
    thumbnailAssetId: input.thumbnailAssetId ?? input.coverAssetId ?? null,
    spineText: input.spineText ?? input.title,
    spineColor: input.spineColor ?? '#8a9a82',
    thickness: input.thickness ?? 0.16,
    tilt: input.tilt ?? 0,
    uploadedAt: input.uploadedAt ?? now,
    author: input.author ?? null,
    coverAssetId: input.coverAssetId ?? null,
    isbn: input.isbn ?? null,
    categoryId: input.categoryId ?? null,
    status: input.status ?? 'unread',
    progress: input.progress ?? 0,
    rating: input.rating ?? 0,
    note: input.note ?? '',
    tags: input.tags ?? [],
    records: input.records ?? [],
    featured: input.featured ?? false,
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

export function createCategory(input: Partial<Category> & Pick<Category, 'name'>): Category {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    name: input.name,
    description: input.description ?? '',
    color: input.color ?? '#8a9a82',
    icon: input.icon ?? 'bookmark',
    order: input.order ?? 0,
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

export function createReadingRecord(
  input: Partial<ReadingRecord> & Pick<ReadingRecord, 'progress'>,
): ReadingRecord {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    date: input.date ?? now,
    progress: input.progress,
    note: input.note ?? '',
  }
}

export function createAsset(
  input: Pick<Asset, 'name' | 'kind' | 'mimeType' | 'size' | 'storagePath'> &
    Partial<Asset>,
): Asset {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    name: input.name,
    kind: input.kind,
    mimeType: input.mimeType,
    size: input.size,
    storagePath: input.storagePath,
    thumbnailPath: input.thumbnailPath ?? null,
    favorite: input.favorite ?? false,
    category: input.category ?? '',
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

function zeroTransform(): Transform {
  return { x: 0, y: 0, z: 0 }
}

function unitTransform(): Transform {
  return { x: 1, y: 1, z: 1 }
}

export function createRoom(input: Partial<Room> & Pick<Room, 'name'>): Room {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    name: input.name,
    width: input.width ?? 8,
    depth: input.depth ?? 6,
    height: input.height ?? 3.2,
    wallColor: input.wallColor ?? '#e8e3d9',
    floorColor: input.floorColor ?? '#c9b79f',
    ceilingColor: input.ceilingColor ?? '#f5f2eb',
    lightPreset: input.lightPreset ?? 'daylight',
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

export function createDefaultRoom(): Room {
  return createRoom({ name: '我的书房' })
}

export function createShelfLevel(input: Partial<ShelfLevel>): ShelfLevel {
  return {
    id: input.id ?? createId(),
    name: input.name ?? '新隔层',
    categoryId: input.categoryId ?? null,
    stylePreset: input.stylePreset ?? 'oak',
    height: input.height ?? 0.8,
    gap: input.gap ?? 0.01,
    color: input.color ?? null,
    backgroundAssetId: input.backgroundAssetId ?? null,
  }
}

export function createDefaultShelf(roomId: string, index = 0): Shelf {
  const now = new Date().toISOString()
  return {
    id: createId(),
    roomId,
    name: `书架 ${index + 1}`,
    position: { x: -2 + index * 2.6, y: 0, z: -2.4 },
    rotation: zeroTransform(),
    scale: unitTransform(),
    levels: [0.35, 0.8, 1.25, 1.7].map((height, levelIndex) =>
      createShelfLevel({ name: `第 ${levelIndex + 1} 层`, height }),
    ),
    color: '#9b8268',
    material: 'oak',
    visible: true,
    locked: false,
    layer: index + 1,
    createdAt: now,
    updatedAt: now,
  }
}

const objectNames: Record<SceneObjectKind, string> = {
  furniture: '家具',
  plant: '植物',
  light: '灯具',
  decor: '摆件',
  sticker: '贴纸',
}

export function createSceneObject(
  input: Partial<SceneObject> & Pick<SceneObject, 'roomId' | 'kind'>,
): SceneObject {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    roomId: input.roomId,
    kind: input.kind,
    name: input.name ?? objectNames[input.kind],
    assetId: input.assetId ?? null,
    position: input.position ?? { x: 0, y: 0, z: 0 },
    rotation: input.rotation ?? zeroTransform(),
    scale: input.scale ?? unitTransform(),
    size: input.size ?? { width: 140, height: 140 },
    flipX: input.flipX ?? false,
    flipY: input.flipY ?? false,
    color: input.color ?? '#8a9a82',
    material: input.material ?? 'matte',
    visible: input.visible ?? true,
    locked: input.locked ?? false,
    layer: input.layer ?? 10,
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

export function createPlacement(
  input: Partial<Placement> & Pick<Placement, 'bookId' | 'roomId'>,
): Placement {
  const now = new Date().toISOString()
  return {
    id: input.id ?? createId(),
    bookId: input.bookId,
    roomId: input.roomId,
    shelfId: input.shelfId ?? null,
    levelId: input.levelId ?? null,
    objectId: input.objectId ?? null,
    order: input.order ?? 0,
    position: input.position ?? zeroTransform(),
    rotation: input.rotation ?? zeroTransform(),
    scale: input.scale ?? unitTransform(),
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? now,
  }
}

export function createSceneVersion(
  input: Pick<SceneVersion, 'roomId' | 'label' | 'snapshot'> & { kind?: VersionKind },
): SceneVersion {
  return {
    id: createId(),
    roomId: input.roomId,
    label: input.label,
    kind: input.kind ?? 'manual',
    snapshot: input.snapshot,
    createdAt: new Date().toISOString(),
  }
}
