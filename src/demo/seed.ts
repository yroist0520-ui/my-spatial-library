import { createAsset, createBook, createPlacement } from '../domain/factories'
import type { Book, Category } from '../domain/types'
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

const demoCategories: Array<Pick<Category, 'name' | 'description' | 'color'>> = [
  { name: '自然风光', description: '山川湖海与四季', color: '#6f8f7a' },
  { name: '城市漫游', description: '街头巷尾的记忆', color: '#8a7aa8' },
]

/** 生成一张正方形缩略图，用于 2D 网格与 3D 书封面 */
async function makeThumbnail(blob: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') {
    return blob
  }
  try {
    const bitmap = await createImageBitmap(blob)
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) {
      bitmap.close()
      return blob
    }
    const scale = Math.max(size / bitmap.width, size / bitmap.height)
    const width = bitmap.width * scale
    const height = bitmap.height * scale
    context.drawImage(bitmap, (size - width) / 2, (size - height) / 2, width, height)
    bitmap.close()
    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((result) => resolve(result ?? blob), 'image/jpeg', 0.82)
    })
  } catch {
    return blob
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
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves.find((item) => item.roomId === room.id)
    if (!shelf || shelf.levels.length === 0) {
      return
    }

    const books: Book[] = []

    // 并行下载所有照片（大文件串行会拖慢首屏），再统一入库。
    const loaded = await Promise.all(
      demoPhotos.map(async (photo) => {
        // 相对路径：兼容 GitHub Pages 子路径（/my-spatial-library/）与根路径部署
        const response = await fetch(`${import.meta.env.BASE_URL}samples/${photo.file}`)
        if (!response.ok) {
          throw new Error(`无法加载示例照片 ${photo.file}`)
        }
        const original = await response.blob()
        const thumbnail = await makeThumbnail(original)
        return { original, thumbnail }
      }),
    )

    for (const [index, photo] of demoPhotos.entries()) {
      const { original, thumbnail } = loaded[index]
      const assetId = `demo-asset-${index + 1}`
      const thumbnailId = `demo-thumb-${index + 1}`
      await assetStore.put(assetId, original)
      await assetStore.put(thumbnailId, thumbnail)

      const now = new Date().toISOString()
      useLibraryStore.getState().addAsset(
        createAsset({
          id: assetId,
          name: photo.title,
          kind: 'photo',
          mimeType: original.type || 'image/jpeg',
          size: original.size,
          storagePath: `demo/${photo.file}`,
          thumbnailPath: `demo/thumb-${index + 1}.jpg`,
          category: '示例照片',
          createdAt: now,
        }),
      )
      useLibraryStore.getState().addAsset(
        createAsset({
          id: thumbnailId,
          name: `${photo.title} · 缩略图`,
          kind: 'thumbnail',
          mimeType: 'image/jpeg',
          size: thumbnail.size,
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
        createdAt: now,
        updatedAt: now,
      })
      books.push(book)
      useLibraryStore.getState().addBook(book)
    }

    for (const [index, book] of books.entries()) {
      const level = shelf.levels[index % shelf.levels.length]
      useLibraryStore.getState().addPlacement(
        createPlacement({
          id: `demo-placement-${index + 1}`,
          bookId: book.id,
          roomId: room.id,
          shelfId: shelf.id,
          levelId: level.id,
          order: Math.floor(index / shelf.levels.length),
          position: { x: 0, y: 0, z: 0 },
        }),
      )
    }

    for (const level of shelf.levels) {
      useLibraryStore.getState().arrangeShelfLevel(shelf.id, level.id)
    }
  } catch (error) {
    console.error('示例照片填充失败', error)
  }
}
