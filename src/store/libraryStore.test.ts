import { beforeEach, describe, expect, it } from 'vitest'
import { findBookPlacement } from '../domain/placementInfo'
import {
  createAsset,
  createBook,
  createCategory,
  createPlacement,
  createReadingRecord,
} from '../domain/factories'
import { useLibraryStore } from './libraryStore'

describe('libraryStore', () => {
  beforeEach(() => {
    useLibraryStore.setState({
      books: [],
      categories: [],
      rooms: [],
      shelves: [],
      sceneObjects: [],
      placements: [],
      assets: [],
      versions: [],
      studioBackgroundAssetId: null,
      tombstones: [],
    })
  })

  it('adds a book and persists data without actions', async () => {
    const book = createBook({ title: '测试书籍' })
    useLibraryStore.getState().addBook(book)

    expect(useLibraryStore.getState().books).toHaveLength(1)

    const storage = useLibraryStore.persist.getOptions().storage
    expect(storage).toBeDefined()

    const persisted = await storage!.getItem('my-spatial-library:v1')
    const state = persisted?.state as unknown as Record<string, unknown> | undefined
    const books = state?.books as Array<{ title: string }> | undefined
    expect(books?.[0]?.title).toBe('测试书籍')
    expect(state?.addBook).toBeUndefined()
  })

  it('adds a reading record and updates progress', () => {
    const book = createBook({ title: '阅读中的书' })
    useLibraryStore.getState().addBook(book)
    useLibraryStore
      .getState()
      .addReadingRecord(book.id, createReadingRecord({ progress: 42, note: '读到第三章' }))

    const updated = useLibraryStore.getState().books[0]
    expect(updated.progress).toBe(42)
    expect(updated.records).toHaveLength(1)
    expect(updated.records[0].note).toBe('读到第三章')
  })

  it('unassigns books when a category is removed', () => {
    const category = createCategory({ name: '设计' })
    const book = createBook({ title: '设计之书', categoryId: category.id })
    useLibraryStore.getState().addCategory(category)
    useLibraryStore.getState().addBook(book)
    useLibraryStore.getState().removeCategory(category.id)

    expect(useLibraryStore.getState().categories).toHaveLength(0)
    expect(useLibraryStore.getState().books[0].categoryId).toBeNull()
  })

  it('creates a default room and shelf with levels', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()

    expect(useLibraryStore.getState().rooms).toHaveLength(1)
    expect(useLibraryStore.getState().shelves).toHaveLength(1)
    expect(useLibraryStore.getState().shelves[0].roomId).toBe(room.id)
    expect(useLibraryStore.getState().shelves[0].levels).toHaveLength(4)
  })

  it('removes placements when their shelf level is removed', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves[0]
    const level = shelf.levels[0]
    const book = createBook({ title: '空间里的书' })
    useLibraryStore.getState().addBook(book)
    useLibraryStore
      .getState()
      .addPlacement(
        createPlacement({
          bookId: book.id,
          roomId: room.id,
          shelfId: shelf.id,
          levelId: level.id,
        }),
      )

    expect(useLibraryStore.getState().placements).toHaveLength(1)
    useLibraryStore.getState().removeShelfLevel(shelf.id, level.id)
    expect(useLibraryStore.getState().placements).toHaveLength(0)
  })

  it('updates asset metadata and clears background on removal', () => {
    const asset = createAsset({
      name: '贴纸.png',
      kind: 'sticker',
      mimeType: 'image/png',
      size: 100,
      storagePath: 'asset-1',
    })
    useLibraryStore.getState().addAsset(asset)
    useLibraryStore.getState().updateAsset(asset.id, { favorite: true })
    useLibraryStore.getState().setStudioBackgroundAssetId(asset.id)

    expect(useLibraryStore.getState().assets[0].favorite).toBe(true)
    expect(useLibraryStore.getState().studioBackgroundAssetId).toBe(asset.id)

    useLibraryStore.getState().removeAsset(asset.id)
    expect(useLibraryStore.getState().assets).toHaveLength(0)
    expect(useLibraryStore.getState().studioBackgroundAssetId).toBeNull()
  })

  it('saves and restores a studio version', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const originalName = useLibraryStore.getState().rooms[0].name

    useLibraryStore.getState().updateRoom(room.id, { name: '临时名称' })
    const version = useLibraryStore.getState().saveVersion('测试版本', room.id)
    useLibraryStore.getState().updateRoom(room.id, { name: '修改后' })
    useLibraryStore.getState().restoreVersion(version.id)

    expect(useLibraryStore.getState().versions).toHaveLength(1)
    expect(useLibraryStore.getState().rooms[0].name).toBe('临时名称')
    expect(originalName).toBe('我的书房')
  })

  it('records a tombstone when a book is removed', () => {
    const book = createBook({ title: '要删除的书' })
    useLibraryStore.getState().addBook(book)
    useLibraryStore.getState().removeBook(book.id)

    expect(useLibraryStore.getState().tombstones).toEqual([
      expect.objectContaining({ collection: 'books', id: book.id }),
    ])
  })

  it('applies remote upserts and deletes', () => {
    const book = createBook({ title: '云端书' })
    useLibraryStore.getState().upsertRemoteItem('books', book as unknown as Record<string, unknown>)
    expect(useLibraryStore.getState().books[0].title).toBe('云端书')

    useLibraryStore.getState().deleteLocalItem('books', book.id)
    expect(useLibraryStore.getState().books).toHaveLength(0)
  })

  it('arranges a shelf level with natural spacing', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves[0]
    const level = shelf.levels[0]
    const books = [
      createBook({ title: '书 A', thickness: 0.2 }),
      createBook({ title: '书 B', thickness: 0.12 }),
      createBook({ title: '书 C', thickness: 0.16 }),
    ]
    books.forEach((book) => useLibraryStore.getState().addBook(book))
    const placements = books.map((book, index) =>
      createPlacement({
        bookId: book.id,
        roomId: room.id,
        shelfId: shelf.id,
        levelId: level.id,
        order: index,
        position: { x: index * 0.5, y: 0, z: 0 },
      }),
    )
    placements.forEach((placement) => useLibraryStore.getState().addPlacement(placement))

    useLibraryStore.getState().arrangeShelfLevel(shelf.id, level.id)

    const arranged = useLibraryStore
      .getState()
      .placements.filter((placement) => placement.levelId === level.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))

    expect(arranged.map((placement) => placement.order)).toEqual([0, 1, 2])
    for (let index = 1; index < arranged.length; index += 1) {
      expect(arranged[index].position.x).toBeGreaterThan(arranged[index - 1].position.x)
    }
    // 所有书都落在层板上
    arranged.forEach((placement) => {
      expect(placement.position.y).toBeGreaterThan(level.height)
    })
  })

  it('moves a placement to another level and re-arranges both levels', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves[0]
    const [levelA, levelB] = shelf.levels
    const book = createBook({ title: '要移动的书' })
    useLibraryStore.getState().addBook(book)
    const placement = createPlacement({
      bookId: book.id,
      roomId: room.id,
      shelfId: shelf.id,
      levelId: levelA.id,
      position: { x: -0.5, y: levelA.height + 0.2, z: 0 },
    })
    useLibraryStore.getState().addPlacement(placement)

    useLibraryStore.getState().movePlacementToLevel(placement.id, shelf.id, levelB.id)

    const moved = useLibraryStore.getState().placements.find((item) => item.id === placement.id)
    expect(moved?.levelId).toBe(levelB.id)
    expect(moved?.position.y).toBeGreaterThan(levelB.height)

    // 原隔层被重新整理，x 坐标回到层内起始位置
    const remaining = useLibraryStore.getState().placements.filter(
      (item) => item.levelId === levelA.id,
    )
    expect(remaining).toHaveLength(0)
  })

  it('settles a dragged placement onto the nearest level and sorts by x', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves[0]
    const [levelA, , levelC] = shelf.levels
    const books = [
      createBook({ title: '第一本', thickness: 0.16 }),
      createBook({ title: '第二本', thickness: 0.16 }),
    ]
    books.forEach((book) => useLibraryStore.getState().addBook(book))

    const first = createPlacement({
      bookId: books[0].id,
      roomId: room.id,
      shelfId: shelf.id,
      levelId: levelA.id,
      order: 0,
      position: { x: -0.6, y: levelA.height + 0.2, z: 0 },
    })
    const second = createPlacement({
      bookId: books[1].id,
      roomId: room.id,
      shelfId: shelf.id,
      levelId: levelA.id,
      order: 1,
      position: { x: -0.4, y: levelA.height + 0.2, z: 0 },
    })
    useLibraryStore.getState().addPlacement(first)
    useLibraryStore.getState().addPlacement(second)

    // 模拟把第二本书拖到第三层的高度
    useLibraryStore.getState().updatePlacement(second.id, {
      position: { x: 0, y: levelC.height + 0.2, z: 0 },
    })
    useLibraryStore.getState().settlePlacement(second.id)

    const settled = useLibraryStore.getState().placements.find((item) => item.id === second.id)
    expect(settled?.levelId).toBe(levelC.id)

    // 同层拖动换位：交换 x 后按 x 重新排序
    useLibraryStore.getState().updatePlacement(first.id, {
      levelId: levelC.id,
      position: { x: 0.2, y: settled?.position.y ?? levelC.height + 0.2, z: 0 },
    })
    useLibraryStore.getState().settlePlacement(first.id)

    const levelCPlacements = useLibraryStore
      .getState()
      .placements.filter((placement) => placement.levelId === levelC.id)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    expect(levelCPlacements.map((placement) => placement.bookId)).toEqual([
      books[1].id,
      books[0].id,
    ])
  })

  it('round-trips photo fields through remote upserts', () => {
    const book = createBook({
      title: '云端照片',
      name: '海边日落',
      description: '2026 年夏天',
      spineText: '旅行',
      thickness: 0.22,
      tilt: 0.05,
      originalAssetId: 'asset-1',
      thumbnailAssetId: 'asset-2',
    })
    useLibraryStore
      .getState()
      .upsertRemoteItem('books', book as unknown as Record<string, unknown>)

    const stored = useLibraryStore.getState().books[0]
    expect(stored.name).toBe('海边日落')
    expect(stored.description).toBe('2026 年夏天')
    expect(stored.spineText).toBe('旅行')
    expect(stored.thickness).toBe(0.22)
    expect(stored.tilt).toBe(0.05)
    expect(stored.originalAssetId).toBe('asset-1')
    expect(stored.thumbnailAssetId).toBe('asset-2')
  })

  it('keeps 2D and 3D consistent when a photo is deleted', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves.find((item) => item.roomId === room.id)
    expect(shelf).toBeDefined()
    const level = shelf!.levels[0]

    const book = createBook({ title: '待删除照片' })
    useLibraryStore.getState().addBook(book)
    useLibraryStore.getState().addPlacement(
      createPlacement({
        bookId: book.id,
        roomId: room.id,
        shelfId: shelf!.id,
        levelId: level.id,
      }),
    )
    expect(useLibraryStore.getState().placements).toHaveLength(1)

    // 2D 删除照片后，3D 摆放同步清理并写墓碑
    useLibraryStore.getState().removeBook(book.id)
    const state = useLibraryStore.getState()
    expect(state.books).toHaveLength(0)
    expect(state.placements).toHaveLength(0)
    expect(state.tombstones.some((t) => t.collection === 'books' && t.id === book.id)).toBe(true)
    expect(
      state.tombstones.some((t) => t.collection === 'placements'),
    ).toBe(true)
  })

  it('reflects placement lookup for the 2D photo shelf', () => {
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const shelf = useLibraryStore.getState().shelves.find((item) => item.roomId === room.id)!
    const level = shelf.levels[0]

    const placed = createBook({ title: '已摆放' })
    const floating = createBook({ title: '未摆放' })
    useLibraryStore.getState().addBook(placed)
    useLibraryStore.getState().addBook(floating)
    useLibraryStore.getState().addPlacement(
      createPlacement({
        bookId: placed.id,
        roomId: room.id,
        shelfId: shelf.id,
        levelId: level.id,
      }),
    )

    const placementInfo = findBookPlacement(placed.id, useLibraryStore.getState().placements, [
      shelf,
    ])
    expect(placementInfo?.shelfName).toBe(shelf.name)
    expect(placementInfo?.levelName).toBe(level.name)
    expect(
      findBookPlacement(floating.id, useLibraryStore.getState().placements, [shelf]),
    ).toBeNull()

    // 从书架取下后查询同步失效
    const placementId = placementInfo!.placementId
    useLibraryStore.getState().removePlacement(placementId)
    expect(
      findBookPlacement(placed.id, useLibraryStore.getState().placements, [shelf]),
    ).toBeNull()
  })
})
