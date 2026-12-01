import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type {
  Asset,
  Book,
  Category,
  ReadingRecord,
} from '../domain/types'
import type { ThemeColors } from '../domain/theme'
import { migratePhotoBook } from '../domain/photoMigration'
import { localStore } from '../storage/indexedDb'
import type { SyncCollection, Tombstone } from '../sync/types'

export interface LibraryState {
  books: Book[]
  categories: Category[]
  assets: Asset[]
  tombstones: Tombstone[]
  themeId: string
  themeOverrides: Partial<ThemeColors>
  /** 2D 藏书的手动排序（bookId 列表） */
  bookOrder: string[]
  setTheme: (id: string) => void
  setThemeColor: (key: keyof ThemeColors, color: string) => void
  resetThemeColors: () => void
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
  upsertRemoteItem: (collection: SyncCollection, item: Record<string, unknown>) => void
  deleteLocalItem: (collection: SyncCollection, id: string) => void
  addTombstone: (collection: SyncCollection, id: string) => void
  clearTombstones: () => void
  migratePhotoBooks: () => void
  resetLocalData: () => void
}

const emptyData = {
  books: [] as Book[],
  categories: [] as Category[],
  assets: [] as Asset[],
  tombstones: [] as Tombstone[],
  themeId: 'light',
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
    (set) => ({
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
        set((state) => ({
          books: state.books.filter((book) => book.id !== id),
          tombstones: withTombstone(state.tombstones, 'books', id),
          bookOrder: state.bookOrder.filter((bookId) => bookId !== id),
        })),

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
            category.id === id ? { ...category, ...patch, updatedAt: new Date().toISOString() } : category,
          ),
        })),

      removeCategory: (id) =>
        set((state) => ({
          categories: state.categories.filter((category) => category.id !== id),
          tombstones: withTombstone(state.tombstones, 'categories', id),
          books: state.books.map((book) =>
            book.categoryId === id ? { ...book, categoryId: null, updatedAt: new Date().toISOString() } : book,
          ),
        })),

      addAsset: (asset) => set((state) => ({ assets: [...state.assets, asset] })),

      updateAsset: (id, patch) =>
        set((state) => ({
          assets: state.assets.map((asset) =>
            asset.id === id ? { ...asset, ...patch, updatedAt: new Date().toISOString() } : asset,
          ),
        })),

      removeAsset: (id) =>
        set((state) => ({
          assets: state.assets.filter((asset) => asset.id !== id),
          tombstones: withTombstone(state.tombstones, 'assets', id),
          books: state.books.map((book) => {
            if (
              book.coverAssetId !== id &&
              book.originalAssetId !== id &&
              book.thumbnailAssetId !== id
            ) {
              return book
            }
            return {
              ...book,
              coverAssetId: book.coverAssetId === id ? null : book.coverAssetId,
              originalAssetId: book.originalAssetId === id ? null : book.originalAssetId,
              thumbnailAssetId: book.thumbnailAssetId === id ? null : book.thumbnailAssetId,
              updatedAt: new Date().toISOString(),
            }
          }),
        })),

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
          if (collection === 'assets') {
            const value = item as unknown as Asset
            return {
              assets: state.assets.some((entry) => entry.id === value.id)
                ? state.assets.map((entry) => (entry.id === value.id ? value : entry))
                : [...state.assets, value],
            }
          }
          return {}
        }),

      deleteLocalItem: (collection, id) =>
        set((state) => {
          if (collection === 'books') return { books: state.books.filter((entry) => entry.id !== id) }
          if (collection === 'categories') return { categories: state.categories.filter((entry) => entry.id !== id) }
          if (collection === 'assets') return { assets: state.assets.filter((entry) => entry.id !== id) }
          return {}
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

      resetLocalData: () => set(emptyData),
    }),
    {
      name: 'my-spatial-library:v1',
      storage: createJSONStorage(() => localStore),
      partialize: (state) => ({
        books: state.books,
        categories: state.categories,
        assets: state.assets,
        tombstones: state.tombstones,
        themeId: state.themeId,
        themeOverrides: state.themeOverrides,
        bookOrder: state.bookOrder,
      }),
    },
  ),
)
