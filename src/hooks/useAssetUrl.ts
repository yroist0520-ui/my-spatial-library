import { useEffect, useState } from 'react'
import { assetStore } from '../storage/indexedDb'

/** 模块级 Blob 缓存：同一资源只从 IndexedDB 读取一次 */
const blobCache = new Map<string, Promise<Blob | null>>()

function loadBlob(assetId: string): Promise<Blob | null> {
  let cached = blobCache.get(assetId)
  if (!cached) {
    cached = assetStore.get(assetId).catch(() => null)
    blobCache.set(assetId, cached)
  }
  return cached
}

/** 预加载资源的 Blob，供详情页相邻图片提前解码 */
export function preloadAsset(assetId: string | null): void {
  if (!assetId) return
  void loadBlob(assetId)
}

export function useAssetUrl(assetId: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    if (!assetId) {
      setUrl(null)
      return
    }

    loadBlob(assetId)
      .then((blob) => {
        if (cancelled || !blob || typeof URL.createObjectURL !== 'function') {
          return
        }
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => setUrl(null))

    return () => {
      cancelled = true
      if (objectUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl)
      }
    }
  }, [assetId])

  return url
}
