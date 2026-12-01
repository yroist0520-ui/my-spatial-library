import { useEffect, useState } from 'react'
import { assetStore } from '../storage/indexedDb'

export function useAssetUrl(assetId: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let objectUrl: string | null = null

    if (!assetId) {
      setUrl(null)
      return
    }

    assetStore
      .get(assetId)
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
