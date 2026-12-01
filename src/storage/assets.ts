import { createAsset } from '../domain/factories'
import { createId } from '../domain/id'
import type { Asset, AssetKind } from '../domain/types'
import { assetStore } from './indexedDb'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
const MAX_SIZE = 8 * 1024 * 1024

function validateFile(file: File): void {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('仅支持 PNG、JPG、WEBP、SVG 图片')
  }
  if (file.size > MAX_SIZE) {
    throw new Error('图片不能超过 8MB')
  }
}

export async function saveAssetFile(file: File, kind: AssetKind = 'cover'): Promise<Asset> {
  validateFile(file)
  const id = createId()
  await assetStore.put(id, file)

  return createAsset({
    id,
    name: file.name,
    kind,
    mimeType: file.type,
    size: file.size,
    storagePath: id,
  })
}

export async function replaceAssetFile(asset: Asset, file: File): Promise<Asset> {
  validateFile(file)
  await assetStore.put(asset.id, file)
  return createAsset({
    ...asset,
    name: file.name,
    mimeType: file.type,
    size: file.size,
    storagePath: asset.id,
    updatedAt: new Date().toISOString(),
  })
}

export async function deleteAssetFile(id: string): Promise<void> {
  await assetStore.remove(id)
}
