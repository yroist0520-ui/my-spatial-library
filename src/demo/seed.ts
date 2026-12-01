import { createAsset, createBook } from '../domain/factories'
import { assetStore } from '../storage/indexedDb'
import { useLibraryStore } from '../store/libraryStore'

interface DemoPhoto {
  file: string
  title: string
  description: string
  spineColor: string
  thickness: number
  tilt: number
  category: number
}

const demoPhotos: DemoPhoto[] = [
  {
    file: 'photo-1.jpg',
    title: '京都 · 樱花雨',
    description: '春日京都，花瓣随风飘落，暖阳下的宁静街巷。',
    spineColor: '#d98fa6',
    thickness: 0.19,
    tilt: 0.05,
    category: 0,
  },
  {
    file: 'photo-2.jpg',
    title: '冰岛 · 黑沙滩',
    description: '火山黑沙与白色浪花，日落把天空染成橙红色。',
    spineColor: '#c96b45',
    thickness: 0.22,
    tilt: -0.04,
    category: 0,
  },
  {
    file: 'photo-3.jpg',
    title: '阿尔卑斯 · 湖光',
    description: '雪山倒映在碧绿的湖面，清晨薄雾还未散去。',
    spineColor: '#5f8f8a',
    thickness: 0.16,
    tilt: 0.03,
    category: 0,
  },
  {
    file: 'photo-4.jpg',
    title: '巴黎 · 黄昏咖啡',
    description: '街角咖啡馆的露天座位，黄昏光线温柔。',
    spineColor: '#b08a5a',
    thickness: 0.18,
    tilt: -0.05,
    category: 1,
  },
  {
    file: 'photo-5.jpg',
    title: '摩洛哥 · 蓝色小镇',
    description: '舍夫沙万的蓝色阶梯巷道，午后阳光明艳。',
    spineColor: '#4a78b0',
    thickness: 0.2,
    tilt: 0.04,
    category: 1,
  },
  {
    file: 'photo-6.jpg',
    title: '城市 · 霓虹夜色',
    description: '夜晚的城市天际线，霓虹与水面的倒影交相辉映。',
    spineColor: '#3d4a72',
    thickness: 0.21,
    tilt: -0.03,
    category: 1,
  },
]

const demoCategories = [
  { name: '自然风光', description: '山川湖海与四季', color: '#6f8f7a' },
  { name: '城市漫游', description: '街头巷尾的记忆', color: '#8a7aa8' },
]

interface GeneratedThumb {
  blob: Blob
  width: number
  height: number
}

/** 生成一张保持原始宽高比的缩略图（长边 512），绝不裁切 */
async function makeThumbnail(blob: Blob): Promise<GeneratedThumb> {
  if (typeof createImageBitmap !== 'function') {
    return { blob, width: 0, height: 0 }
  }
  try {
    const bitmap = await createImageBitmap(blob)
    const width = bitmap.width
    const height = bitmap.height
    const max = 512
    const scale = Math.min(1, max / Math.max(width, height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      return { blob, width, height }
    }
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    const result = await new Promise<GeneratedThumb>((resolve) => {
      canvas.toBlob((thumb) => resolve({ blob: thumb ?? blob, width, height }), 'image/jpeg', 0.82)
    })
    return result
  } catch {
    return { blob, width: 0, height: 0 }
  }
}

let started = false

/**
 * 首次启动时填充演示数据：仅在本地完全没有任何照片时才执行。
 * 一旦用户上传或同步过数据，就再也不会触碰。
 */
export async function seedDemoData(): Promise<void> {
  if (started) {
    return
  }
  started = true

  // store 从 IndexedDB 恢复是异步的；必须等恢复完成再判断数据是否为空，
  // 否则种子数据会被随后的空状态覆盖。
  if (!useLibraryStore.persist.hasHydrated()) {
    await new Promise<void>((resolve) => {
      let done = false
      const finish = (): void => {
        if (!done) {
          done = true
          resolve()
        }
      }
      useLibraryStore.persist.onFinishHydration(finish)
      window.setTimeout(finish, 3000)
    })
  }

  const state = useLibraryStore.getState()
  if (state.books.length > 0) {
    return
  }

  try {
    if (state.categories.length === 0) {
      for (const item of demoCategories) {
        useLibraryStore.getState().addCategory({
          id: `demo-cat-${useLibraryStore.getState().categories.length + 1}`,
          name: item.name,
          description: item.description,
          color: item.color,
          icon: 'bookmark',
          order: useLibraryStore.getState().categories.length,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        })
      }
    }

    const categories = useLibraryStore.getState().categories

    // 串行下载并逐张入库：避免并发请求被 CDN 限制，且每张成功后立即可见。
    // 单张失败只跳过该张，不中断整个收藏填充。
    for (const [index, photo] of demoPhotos.entries()) {
      try {
        // 相对路径：兼容 GitHub Pages 子路径（/my-spatial-library/）与根路径部署
        const response = await fetch(`${import.meta.env.BASE_URL}samples/${photo.file}`)
        if (!response.ok) {
          continue
        }
        const original = await response.blob()
        const thumbnail = await makeThumbnail(original)
        const assetId = `demo-asset-${index + 1}`
        const thumbnailId = `demo-thumb-${index + 1}`
        await assetStore.put(assetId, original)
        await assetStore.put(thumbnailId, thumbnail.blob)

        const now = new Date().toISOString()
        const assetRecord = createAsset({
          id: assetId,
          name: photo.title,
          kind: 'photo',
          mimeType: original.type || 'image/jpeg',
          size: original.size,
          storagePath: `demo/${photo.file}`,
          thumbnailPath: `demo/thumb-${index + 1}.jpg`,
          category: '示例照片',
          createdAt: now,
        })
        useLibraryStore.getState().addAsset(assetRecord)
        useLibraryStore.getState().addAsset(
          createAsset({
            id: thumbnailId,
            name: `${photo.title} · 缩略图`,
            kind: 'thumbnail',
            mimeType: 'image/jpeg',
            size: thumbnail.blob.size,
            storagePath: `demo/thumb-${index + 1}.jpg`,
            category: '示例照片',
            createdAt: now,
          }),
        )

        const book = createBook({
          id: `demo-book-${index + 1}`,
          title: photo.title,
          name: photo.title,
          description: photo.description,
          note: photo.description,
          originalAssetId: assetId,
          coverAssetId: assetId,
          thumbnailAssetId: thumbnailId,
          spineText: photo.title.split(' · ')[1] ?? photo.title,
          spineColor: photo.spineColor,
          thickness: photo.thickness,
          tilt: photo.tilt,
          categoryId: categories[photo.category]?.id ?? null,
          featured: index < 2,
          tags: ['示例', '旅行'],
          width: thumbnail.width || undefined,
          height: thumbnail.height || undefined,
          createdAt: now,
          updatedAt: now,
        })
        useLibraryStore.getState().addBook(book)
      } catch {
        continue
      }
    }
  } catch (error) {
    console.error('示例照片填充失败', error)
  }
}
