import type { Book } from './types'

export function bookName(book: Book): string {
  return book.name ?? book.title
}

export function bookDescription(book: Book): string {
  return book.description ?? book.note
}

export function bookThumbnail(book: Book): string | null {
  return book.thumbnailAssetId ?? book.coverAssetId ?? null
}

export function bookOriginal(book: Book): string | null {
  return book.originalAssetId ?? book.coverAssetId ?? null
}

export function bookThickness(book: Book): number {
  return book.thickness ?? 0.16
}

export function bookTilt(book: Book): number {
  return book.tilt ?? 0
}

export function bookSpineColor(book: Book): string {
  return book.spineColor ?? '#8a9a82'
}

/** 原始宽高比（宽/高）；未知时返回 null，由运行时图片加载后回填 */
export function bookAspect(book: Book): number | null {
  if (book.width && book.height && book.width > 0 && book.height > 0) {
    return book.width / book.height
  }
  return null
}

export function migratePhotoBook(book: Book): Book {
  const now = new Date().toISOString()
  return {
    ...book,
    name: book.name ?? book.title,
    description: book.description ?? book.note,
    originalAssetId: book.originalAssetId ?? book.coverAssetId ?? null,
    thumbnailAssetId: book.thumbnailAssetId ?? book.coverAssetId ?? null,
    spineText: book.spineText?.trim() ? book.spineText : bookName(book),
    spineColor: book.spineColor ?? '#8a9a82',
    thickness: book.thickness ?? 0.16,
    tilt: book.tilt ?? 0,
    uploadedAt: book.uploadedAt ?? book.createdAt ?? now,
  }
}
