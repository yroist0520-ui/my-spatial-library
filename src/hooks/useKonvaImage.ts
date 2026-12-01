import { useEffect, useState } from 'react'
import { useAssetUrl } from './useAssetUrl'

export function useKonvaImage(assetId: string | null): HTMLImageElement | null {
  const url = useAssetUrl(assetId)
  const [image, setImage] = useState<HTMLImageElement | null>(null)

  useEffect(() => {
    if (!url || typeof window === 'undefined') {
      setImage(null)
      return
    }
    const element = new window.Image()
    element.onload = () => setImage(element)
    element.onerror = () => setImage(null)
    element.src = url
    return () => {
      element.onload = null
      element.onerror = null
    }
  }, [url])

  return image
}
