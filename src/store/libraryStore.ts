import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  Asset,
  Book,
  Category,
  LibrarySnapshot,
  Placement,
  ReadingRecord,
  Room,
  SceneObject,
  SceneVersion,
  Shelf,
  ShelfLevel,
} from '../domain/types'
import { createDefaultRoom, createDefaultShelf, createSceneVersion } from '../domain/factories'
import { arrangeLevelLayout, restingY } from '../domain/arrangement'
import { migratePhotoBook } from '../domain/photoMigration'
import type { ThemeColors } from '../domain/theme'
import { localStore } from '../storage/indexedDb'
import type { SyncCollection, Tombstone } from '../sync/types'

export interface LibraryState {
  books: Book[]
  categories: Category[]
  rooms: Room[]
  shelves: Shelf[]
  sceneObjects: SceneObject[]
  placements: Placement[]
  assets: Asset[]
  versions: SceneVersion[]
  studioBackgroundAssetId: string | null
  tombstones: Tombstone[]
  /** 主题 id（预设主题）与用户自定义颜色覆盖 */
  themeId: string
  themeOverrides: Partial<ThemeColors>
  setTheme: (id: string) => void
  setThemeColor: (key: keyof ThemeColors, color: string) => void
  resetThemeColors: () => void
  /** 2D 藏书的手动排序（bookId 列表） */
  bookOrder: string[]
  reorderBooks: (orderedIds: string[]) => void
  addBook: (book: Book) => void
  updateBook: (id: string, patch: Partial<Book>) => void
  removeBook: (id: string) => void
  addReadingRecord: (bookId: string, record: ReadingRecord) => void
  addCategory: (category: Category) => void
  updateCategory: (id: string, patch: Partial<Category>) => void
  removeCategory: (id: string) => void
  addAsset: (asset: Asset) => void
  updateAsset: (id: string, patch: Partial<Asset>) => void
  removeAsset: (id: string) => void
  setStudioBackgroundAssetId: (id: string | null) => void
  getStudioSnapshot: () => LibrarySnapshot
  applyStudioSnapshot: (snapshot: LibrarySnapshot) => void
  saveVersion: (label: string, roomId: string) => SceneVersion
  restoreVersion: (id: string) => void
  upsertRemoteItem: (collection: SyncCollection, item: Record<string, unknown>) => void
  deleteLocalItem: (collection: SyncCollection, id: string) => void
  addTombstone: (collection: SyncCollection, id: string) => void
  clearTombstones: () => void
  migratePhotoBooks: () => void
  ensureDefaultRoom: () => Room
  addRoom: (room: Room) => void
  updateRoom: (id: string, patch: Partial<Room>) => void
  addShelf: (shelf: Shelf) => void
  updateShelf: (id: string, patch: Partial<Shelf>) => void
  removeShelf: (id: string) => void
  addShelfLevel: (shelfId: string, level: ShelfLevel) => void
  updateShelfLevel: (shelfId: string, levelId: string, patch: Partial<ShelfLevel>) => void
  removeShelfLevel: (shelfId: string, levelId: string) => void
  addSceneObject: (object: SceneObject) => void
  updateSceneObject: (id: string, patch: Partial<SceneObject>) => void
  removeSceneObject: (id: string) => void
  addPlacement: (placement: Placement) => void
  updatePlacement: (id: string, patch: Partial<Placement>) => void
  removePlacement: (id: string) => void
  arrangeShelfLevel: (shelfId: string, levelId: string) => void
  reorderShelfLevelByX: (shelfId: string, levelId: string) => void
  movePlacementToLevel: (placementId: string, shelfId: string, levelId: string) => void
  settlePlacement: (placementId: string) => void
  resetLocalData: () => void
}

const emptyData = {
  books: [] as Book[],
  categories: [] as Category[],
  rooms: [] as Room[],
  shelves: [] as Shelf[],
  sceneObjects: [] as SceneObject[],
  placements: [] as Placement[],
  assets: [] as Asset[],
  versions: [] as SceneVersion[],
  studioBackgroundAssetId: null as string | null,
  tombstones: [] as Tombstone[],
  themeId: 'paper',
  themeOverrides: {} as Partial<ThemeColors>,
  bookOrder: [] as string[],
}

function withTombstone(
  list: Tombstone[],
  collection: SyncCollection,
  id: string,
): Tombstone[] {
  return [
    ...list.filter((item) => !(item.collection === collection && item.id === id)),
    { collection, id, deletedAt: new Date().toISOString() },
  ]
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      ...emptyData,

      setTheme: (id) => set({ themeId: id, themeOverrides: {} }),

      setThemeColor: (key, color) =>
        set((state) => ({
          themeOverrides: { ...state.themeOverrides, [key]: color },
        })),

      resetThemeColors: () => set({ themeOverrides: {} }),

      reorderBooks: (orderedIds) => set({ bookOrder: orderedIds }),

      addBook: (book) => set((state) => ({ books: [...state.books, book] })),

      updateBook: (id, patch) =>
        set((state) => ({
          books: state.books.map((book) =>
            book.id === id
              ? { ...book, ...patch, updatedAt: new Date().toISOString() }
              : book,
          ),
        })),

      removeBook: (id) =>
        set((state) => {
          const removedPlacements = state.placements.filter(
            (placement) => placement.bookId === id,
          )
          let tombstones = withTombstone(state.tombstones, 'books', id)
          for (const placement of removedPlacements) {
            tombstones = withTombstone(tombstones, 'placements', placement.id)
          }
          return {
            books: state.books.filter((book) => book.id !== id),
            // 删除照片时同步清理它在 3D 书架上的摆放，保持 2D/3D 一致
            placements: state.placements.filter((placement) => placement.bookId !== id),
            tombstones,
          }
        }),

      addReadingRecord: (bookId, record) =>
        set((state) => ({
          books: state.books.map((book) =>
            book.id === bookId
              ? {
                  ...book,
                  progress: record.progress,
                  records: [...book.records, record],
                  updatedAt: new Date().toISOString(),
                }
              : book,
          ),
        })),

      addCategory: (category) => set((state) => ({ categories: [...state.categories, category] })),

      updateCategory: (id, patch) =>
        set((state) => ({
          categories: state.categories.map((category) =>
            category.id === id
              ? { ...category, ...patch, updatedAt: new Date().toISOString() }
              : category,
          ),
        })),

      removeCategory: (id) =>
        set((state) => ({
          categories: state.categories.filter((category) => category.id !== id),
          tombstones: withTombstone(state.tombstones, 'categories', id),
          books: state.books.map((book) =>
            book.categoryId === id
              ? { ...book, categoryId: null, updatedAt: new Date().toISOString() }
              : book,
          ),
        })),

      addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),

      updateAsset: (id, patch) =>
        set((state) => ({
          assets: state.assets.map((asset) =>
            asset.id === id
              ? { ...asset, ...patch, updatedAt: new Date().toISOString() }
              : asset,
          ),
        })),

      removeAsset: (id) =>
        set((state) => ({
          assets: state.assets.filter((asset) => asset.id !== id),
          tombstones: withTombstone(state.tombstones, 'assets', id),
          books: state.books.map((book) =>
            book.coverAssetId === id
              ? { ...book, coverAssetId: null, updatedAt: new Date().toISOString() }
              : book,
          ),
          sceneObjects: state.sceneObjects.map((object) =>
            object.assetId === id ? { ...object, assetId: null } : object,
          ),
          studioBackgroundAssetId:
            state.studioBackgroundAssetId === id ? null : state.studioBackgroundAssetId,
        })),

      setStudioBackgroundAssetId: (id) => set({ studioBackgroundAssetId: id }),

      getStudioSnapshot: () => {
        const state = get()
        return {
          books: state.books,
          categories: state.categories,
          rooms: state.rooms,
          shelves: state.shelves,
          sceneObjects: state.sceneObjects,
          placements: state.placements,
          assets: state.assets,
          studioBackgroundAssetId: state.studioBackgroundAssetId,
        }
      },

      applyStudioSnapshot: (snapshot) =>
        set({
          books: snapshot.books,
          categories: snapshot.categories,
          rooms: snapshot.rooms,
          shelves: snapshot.shelves,
          sceneObjects: snapshot.sceneObjects,
          placements: snapshot.placements ?? [],
          assets: snapshot.assets,
          studioBackgroundAssetId: snapshot.studioBackgroundAssetId ?? null,
        }),

      saveVersion: (label, roomId) => {
        const version = createSceneVersion({
          roomId,
          label,
          snapshot: get().getStudioSnapshot(),
        })
        set((state) => ({ versions: [version, ...state.versions] }))
        return version
      },

      restoreVersion: (id) => {
        const version = get().versions.find((item) => item.id === id)
        if (version) {
          get().applyStudioSnapshot(version.snapshot)
        }
      },

      upsertRemoteItem: (collection, item) =>
        set((state) => {
          if (collection === 'books') {
            const value = item as unknown as Book
            return {
              books: state.books.some((entry) => entry.id === value.id)
                ? state.books.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.books, value],
            }
          }
          if (collection === 'categories') {
            const value = item as unknown as Category
            return {
              categories: state.categories.some((entry) => entry.id === value.id)
                ? state.categories.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.categories, value],
            }
          }
          if (collection === 'rooms') {
            const value = item as unknown as Room
            return {
              rooms: state.rooms.some((entry) => entry.id === value.id)
                ? state.rooms.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.rooms, value],
            }
          }
          if (collection === 'shelves') {
            const value = item as unknown as Shelf
            return {
              shelves: state.shelves.some((entry) => entry.id === value.id)
                ? state.shelves.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.shelves, value],
            }
          }
          if (collection === 'sceneObjects') {
            const value = item as unknown as SceneObject
            return {
              sceneObjects: state.sceneObjects.some((entry) => entry.id === value.id)
                ? state.sceneObjects.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.sceneObjects, value],
            }
          }
          if (collection === 'placements') {
            const value = item as unknown as Placement
            return {
              placements: state.placements.some((entry) => entry.id === value.id)
                ? state.placements.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.placements, value],
            }
          }
          if (collection === 'assets') {
            const value = item as unknown as Asset
            return {
              assets: state.assets.some((entry) => entry.id === value.id)
                ? state.assets.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.assets, value],
            }
          }
          const value = item as unknown as SceneVersion
          return {
            versions: state.versions.some((entry) => entry.id === value.id)
              ? state.versions.map((entry) => (entry.id === value.id ? value : entry))
              : [value, ...state.versions],
          }
        }),

      deleteLocalItem: (collection, id) =>
        set((state) => {
          if (collection === 'books') return { books: state.books.filter((entry) => entry.id !== id) }
          if (collection === 'categories') return { categories: state.categories.filter((entry) => entry.id !== id) }
          if (collection === 'rooms') return { rooms: state.rooms.filter((entry) => entry.id !== id) }
          if (collection === 'shelves') return { shelves: state.shelves.filter((entry) => entry.id !== id) }
          if (collection === 'sceneObjects') return { sceneObjects: state.sceneObjects.filter((entry) => entry.id !== id) }
          if (collection === 'placements') return { placements: state.placements.filter((entry) => entry.id !== id) }
          if (collection === 'assets') return { assets: state.assets.filter((entry) => entry.id !== id) }
          return { versions: state.versions.filter((entry) => entry.id !== id) }
        }),

      addTombstone: (collection, id) =>
        set((state) => ({ tombstones: withTombstone(state.tombstones, collection, id) })),

      clearTombstones: () => set({ tombstones: [] }),

      migratePhotoBooks: () =>
        set((state) => {
          const books = state.books.map(migratePhotoBook)
          const changed = books.some(
            (book, index) =>
              book.name !== state.books[index].name ||
              book.originalAssetId !== state.books[index].originalAssetId ||
              book.spineText !== state.books[index].spineText,
          )
          return changed ? { books } : {}
        }),

      ensureDefaultRoom: () => {
        const existing = get().rooms[0]
        if (existing) {
          return existing
        }
        const room = createDefaultRoom()
        const shelf = createDefaultShelf(room.id)
        set((state) => ({
          rooms: [...state.rooms, room],
          shelves: [...state.shelves, shelf],
        }))
        return room
      },

      addRoom: (room) => set((state) => ({ rooms: [...state.rooms, room] })),

      updateRoom: (id, patch) =>
        set((state) => ({
          rooms: state.rooms.map((room) =>
            room.id === id ? { ...room, ...patch, updatedAt: new Date().toISOString() } : room,
          ),
        })),

      addShelf: (shelf) => set((state) => ({ shelves: [...state.shelves, shelf] })),

      updateShelf: (id, patch) =>
        set((state) => ({
          shelves: state.shelves.map((shelf) =>
            shelf.id === id ? { ...shelf, ...patch, updatedAt: new Date().toISOString() } : shelf,
          ),
        })),

      removeShelf: (id) =>
        set((state) => ({
          shelves: state.shelves.filter((shelf) => shelf.id !== id),
          tombstones: withTombstone(state.tombstones, 'shelves', id),
          placements: state.placements.filter((placement) => placement.shelfId !== id),
        })),

      addShelfLevel: (shelfId, level) =>
        set((state) => ({
          shelves: state.shelves.map((shelf) =>
            shelf.id === shelfId
              ? {
                  ...shelf,
                  levels: [...shelf.levels, level],
                  updatedAt: new Date().toISOString(),
                }
              : shelf,
          ),
        })),

      updateShelfLevel: (shelfId, levelId, patch) =>
        set((state) => ({
          shelves: state.shelves.map((shelf) =>
            shelf.id === shelfId
              ? {
                  ...shelf,
                  levels: shelf.levels.map((level) =>
                    level.id === levelId ? { ...level, ...patch } : level,
                  ),
                  updatedAt: new Date().toISOString(),
                }
              : shelf,
          ),
        })),

      removeShelfLevel: (shelfId, levelId) =>
        set((state) => ({
          shelves: state.shelves.map((shelf) =>
            shelf.id === shelfId
              ? {
                  ...shelf,
                  levels: shelf.levels.filter((level) => level.id !== levelId),
                  updatedAt: new Date().toISOString(),
                }
              : shelf,
          ),
          placements: state.placements.filter((placement) => placement.levelId !== levelId),
        })),

      addSceneObject: (object) => set((state) => ({ sceneObjects: [...state.sceneObjects, object] })),

      updateSceneObject: (id, patch) =>
        set((state) => ({
          sceneObjects: state.sceneObjects.map((object) =>
            object.id === id
              ? { ...object, ...patch, updatedAt: new Date().toISOString() }
              : object,
          ),
        })),

      removeSceneObject: (id) =>
        set((state) => ({
          sceneObjects: state.sceneObjects.filter((object) => object.id !== id),
          tombstones: withTombstone(state.tombstones, 'sceneObjects', id),
          placements: state.placements.filter((placement) => placement.objectId !== id),
        })),

      addPlacement: (placement) => set((state) => ({ placements: [...state.placements, placement] })),

      updatePlacement: (id, patch) =>
        set((state) => ({
          placements: state.placements.map((placement) =>
            placement.id === id
              ? { ...placement, ...patch, updatedAt: new Date().toISOString() }
              : placement,
          ),
        })),

      removePlacement: (id) =>
        set((state) => ({
          placements: state.placements.filter((placement) => placement.id !== id),
          tombstones: withTombstone(state.tombstones, 'placements', id),
        })),

      arrangeShelfLevel: (shelfId, levelId) => {
        const state = get()
        const shelf = state.shelves.find((item) => item.id === shelfId)
        const level = shelf?.levels.find((item) => item.id === levelId)
        if (!shelf || !level) {
          return
        }
        const levelPlacements = state.placements.filter(
          (placement) => placement.shelfId === shelfId && placement.levelId === levelId,
        )
        const layout = arrangeLevelLayout(levelPlacements, state.books, level)
        const now = new Date().toISOString()
        set((current) => ({
          placements: current.placements.map((placement) => {
            const target = layout.find((item) => item.id === placement.id)
            if (!target) {
              return placement
            }
            return {
              ...placement,
              order: target.order,
              position: target.position,
              updatedAt: now,
            }
          }),
        }))
      },

      reorderShelfLevelByX: (shelfId, levelId) => {
        const state = get()
        const levelPlacements = state.placements
          .filter((placement) => placement.shelfId === shelfId && placement.levelId === levelId)
          .sort((a, b) => a.position.x - b.position.x)
        const now = new Date().toISOString()
        set((current) => ({
          placements: current.placements.map((placement) => {
            const index = levelPlacements.findIndex((item) => item.id === placement.id)
            return index >= 0
              ? { ...placement, order: index, updatedAt: now }
              : placement
          }),
        }))
        get().arrangeShelfLevel(shelfId, levelId)
      },

      movePlacementToLevel: (placementId, shelfId, levelId) => {
        const state = get()
        const placement = state.placements.find((item) => item.id === placementId)
        const shelf = state.shelves.find((item) => item.id === shelfId)
        const level = shelf?.levels.find((item) => item.id === levelId)
        if (!placement || !shelf || !level) {
          return
        }
        const previousLevelId = placement.levelId
        const targetCount = state.placements.filter(
          (item) => item.shelfId === shelfId && item.levelId === levelId && item.id !== placementId,
        ).length
        get().updatePlacement(placementId, {
          shelfId,
          levelId,
          order: targetCount,
          position: { ...placement.position, y: restingY(level) },
        })
        get().arrangeShelfLevel(shelfId, levelId)
        if (previousLevelId && previousLevelId !== levelId) {
          get().arrangeShelfLevel(shelfId, previousLevelId)
        }
      },

      settlePlacement: (placementId) => {
        const state = get()
        const placement = state.placements.find((item) => item.id === placementId)
        const shelf = state.shelves.find((item) => item.id === placement?.shelfId)
        if (!placement || !shelf || shelf.levels.length === 0) {
          return
        }
        let targetLevel = shelf.levels[0]
        let bestDistance = Number.POSITIVE_INFINITY
        for (const level of shelf.levels) {
          const distance = Math.abs(placement.position.y - restingY(level))
          if (distance < bestDistance) {
            bestDistance = distance
            targetLevel = level
          }
        }
        if (!targetLevel) {
          return
        }
        if (targetLevel.id !== placement.levelId) {
          get().movePlacementToLevel(placementId, shelf.id, targetLevel.id)
        } else {
          get().reorderShelfLevelByX(shelf.id, targetLevel.id)
        }
      },

      resetLocalData: () => set(emptyData),
    }),
    {
      name: 'my-spatial-library:v1',
      storage: createJSONStorage(() => localStore),
      partialize: (state) => ({
        books: state.books,
        categories: state.categories,
        rooms: state.rooms,
        shelves: state.shelves,
        sceneObjects: state.sceneObjects,
        placements: state.placements,
        assets: state.assets,
        versions: state.versions,
      studioBackgroundAssetId: state.studioBackgroundAssetId,
      tombstones: state.tombstones,
      themeId: state.themeId,
      themeOverrides: state.themeOverrides,
      bookOrder: state.bookOrder,
    }),
    },
  ),
)
