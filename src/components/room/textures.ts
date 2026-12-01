import { useEffect, useState } from 'react'
import * as THREE from 'three'
import { assetStore } from '../../storage/indexedDb'

const textureCache = new Map<string, Promise<THREE.Texture>>()

function configureTexture(texture: THREE.Texture): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

function loadTexture(assetId: string): Promise<THREE.Texture> {
  const cached = textureCache.get(assetId)
  if (cached) {
    return cached
  }

  const promise = assetStore
    .get(assetId)
    .then((blob) => {
      if (!blob || typeof URL.createObjectURL !== 'function') {
        throw new Error('asset unavailable')
      }
      const url = URL.createObjectURL(blob)
      return new Promise<THREE.Texture>((resolve, reject) => {
        new THREE.TextureLoader().load(
          url,
          (texture) => {
            URL.revokeObjectURL(url)
            resolve(configureTexture(texture))
          },
          undefined,
          () => {
            URL.revokeObjectURL(url)
            reject(new Error('texture load failed'))
          },
        )
      })
    })
    .catch((error: unknown) => {
      textureCache.delete(assetId)
      throw error
    })

  textureCache.set(assetId, promise)
  return promise
}

export function useBookTexture(assetId: string | null): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    let cancelled = false
    setTexture(null)

    if (!assetId) {
      return
    }

    loadTexture(assetId)
      .then((loaded) => {
        if (!cancelled) {
          setTexture(loaded)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTexture(null)
        }
      })

    return () => {
      cancelled = true
    }
  }, [assetId])

  return texture
}

const spineCache = new Map<string, THREE.CanvasTexture>()

function readableTextColor(background: string): string {
  try {
    const hex = background.replace('#', '')
    if (hex.length !== 6) {
      return '#f5f2ea'
    }
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.62 ? '#2f2c26' : '#f5f2ea'
  } catch {
    return '#f5f2ea'
  }
}

/**
 * 生成书脊纹理：以书脊颜色为底、书名竖排书写。
 * 返回 null 时调用方回退为纯色材质。
 */
export function getSpineTexture(text: string, color: string): THREE.CanvasTexture | null {
  const trimmed = text.trim()
  if (!trimmed || typeof document === 'undefined') {
    return null
  }

  const key = `${trimmed}|${color}`
  const cached = spineCache.get(key)
  if (cached) {
    return cached
  }

  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    return null
  }

  ctx.fillStyle = color
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = readableTextColor(color)

  const chars = [...trimmed].slice(0, 14)
  const charCount = chars.length
  const size = charCount > 0 ? Math.min(46, Math.floor((canvas.height - 60) / charCount)) : 40
  ctx.font = `500 ${size}px "Noto Serif SC", "Songti SC", serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const startY = canvas.height / 2 - ((charCount - 1) * size) / 2
  chars.forEach((char, index) => {
    ctx.fillText(char, canvas.width / 2, startY + index * size)
  })

  const texture = new THREE.CanvasTexture(canvas)
  configureTexture(texture)
  spineCache.set(key, texture)
  return texture
}
