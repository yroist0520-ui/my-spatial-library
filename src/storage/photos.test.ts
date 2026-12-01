import { describe, expect, it } from 'vitest'
import { savePhotoFile } from './photos'
import { assetStore } from './indexedDb'

describe('savePhotoFile', () => {
  it('creates a photo book with original and thumbnail assets', async () => {
    const file = new File(['photo-bytes'], '海边.jpg', { type: 'image/jpeg' })
    const saved = await savePhotoFile(file)

    expect(saved.book.name).toBe('海边')
    expect(saved.assets).toHaveLength(2)
    expect(saved.assets.map((asset) => asset.kind)).toEqual(['photo', 'thumbnail'])
    expect(await assetStore.get(saved.book.originalAssetId ?? '')).not.toBeNull()
    expect(await assetStore.get(saved.book.thumbnailAssetId ?? '')).not.toBeNull()
  })

  it('rejects unsupported formats', async () => {
    const file = new File(['<svg />'], '图案.svg', { type: 'image/svg+xml' })
    await expect(savePhotoFile(file)).rejects.toThrow('照片仅支持 JPG、PNG、WEBP')
  })
})
