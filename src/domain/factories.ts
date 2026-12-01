import { createId } from './id'
import type {
  Asset,
  Book,
  Category,
  ReadingRecord,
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
    width: input.width,
    height: input.height,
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
    coverAssetId: input.coverAssetId ?? null,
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
