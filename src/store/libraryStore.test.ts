import { beforeEach, describe, expect, it } from 'vitest'
import {
  createAsset,
  createBook,
  createCategory,
  createReadingRecord,
} from '../domain/factories'
import { useLibraryStore } from './libraryStore'

describe('libraryStore', () => {
  beforeEach(() => {
    useLibraryStore.setState({
      books: [],
      categories: [],
      assets: [],
      tombstones: [],
      bookOrder: [],
      themeId: 'light',
      themeOverrides: {},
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

  it('round-trips photo fields through remote upserts', () => {
    const book = createBook({
      title: '云端照片',
      name: '海边日落',
      description: '2026 年夏天',
      originalAssetId: 'asset-1',
      thumbnailAssetId: 'asset-2',
    })
    useLibraryStore
      .getState()
      .upsertRemoteItem('books', book as unknown as Record<string, unknown>)

    const stored = useLibraryStore.getState().books[0]
    expect(stored.name).toBe('海边日落')
    expect(stored.description).toBe('2026 年夏天')
    expect(stored.originalAssetId).toBe('asset-1')
    expect(stored.thumbnailAssetId).toBe('asset-2')
  })

  it('clears all photo references when an asset is removed', () => {
    const asset = createAsset({
      name: '照片.jpg',
      kind: 'photo',
      mimeType: 'image/jpeg',
      size: 100,
      storagePath: 'asset-1',
    })
    const book = createBook({
      title: '引用照片的书',
      originalAssetId: asset.id,
      thumbnailAssetId: asset.id,
      coverAssetId: asset.id,
    })
    useLibraryStore.getState().addAsset(asset)
    useLibraryStore.getState().addBook(book)
    useLibraryStore.getState().removeAsset(asset.id)

    const updated = useLibraryStore.getState().books[0]
    expect(updated.originalAssetId).toBeNull()
    expect(updated.thumbnailAssetId).toBeNull()
    expect(updated.coverAssetId).toBeNull()
  })

  it('reorders books and persists the manual order', () => {
    const a = createBook({ title: 'A' })
    const b = createBook({ title: 'B' })
    useLibraryStore.getState().addBook(a)
    useLibraryStore.getState().addBook(b)
    useLibraryStore.getState().reorderBooks([b.id, a.id])

    expect(useLibraryStore.getState().bookOrder).toEqual([b.id, a.id])
  })

  it('removes the deleted book from the manual order', () => {
    const a = createBook({ title: 'A' })
    const b = createBook({ title: 'B' })
    useLibraryStore.getState().addBook(a)
    useLibraryStore.getState().addBook(b)
    useLibraryStore.getState().reorderBooks([b.id, a.id])
    useLibraryStore.getState().removeBook(a.id)

    expect(useLibraryStore.getState().bookOrder).toEqual([b.id])
  })
})
