import { createAsset, createBook } from '../domain/factories'
import { createId } from '../domain/id'
import type { Asset, Book, ID } from '../domain/types'
import { assetStore } from './indexedDb'

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 20 * 1024 * 1024

function validatePhoto(file: File): void {
  if (!PHOTO_TYPES.includes(file.type)) {
    throw new Error('照片仅支持 JPG、PNG、WEBP')
  }
  if (file.size > MAX_SIZE) {
    throw new Error('单张照片不能超过 20MB')
  }
}

function fileNameToTitle(name: string): string {
  return name.replace(/\.[^.]+$/, '') || '未命名照片'
}

async function generateThumbnail(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') {
    return file
  }

  const bitmap = await createImageBitmap(file)
  const max = 480
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')

  if (!context) {
    bitmap.close()
    return file
  }

  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => resolve(blob ?? file),
      'image/webp',
      0.82,
    )
  })
}

export interface SavedPhoto {
  book: Book
  assets: Asset[]
}

export async function savePhotoFile(file: File, categoryId: ID | null = null): Promise<SavedPhoto> {
  validatePhoto(file)

  const originalId = createId()
  const thumbnailId = createId()
  const thumbnail = await generateThumbnail(file)

  await assetStore.put(originalId, file)
  await assetStore.put(thumbnailId, thumbnail)

  const title = fileNameToTitle(file.name)
  const now = new Date().toISOString()

  const originalAsset = createAsset({
    id: originalId,
    name: file.name,
    kind: 'photo',
    mimeType: file.type,
    size: file.size,
    storagePath: originalId,
    thumbnailPath: thumbnailId,
  })

  const thumbnailAsset = createAsset({
    id: thumbnailId,
    name: `${title} · 缩略图`,
    kind: 'thumbnail',
    mimeType: thumbnail.type || 'image/webp',
    size: thumbnail.size,
    storagePath: thumbnailId,
  })

  const book = createBook({
    title,
    name: title,
    description: '',
    originalAssetId: originalId,
    thumbnailAssetId: thumbnailId,
    coverAssetId: thumbnailId,
    spineText: title,
    categoryId,
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  })

  return { book, assets: [originalAsset, thumbnailAsset] }
}
