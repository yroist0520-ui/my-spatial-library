import { Boxes, FolderPlus, Pencil, Search, Upload } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { CategoryEditor } from '../components/library/CategoryEditor'
import { CoverImage } from '../components/library/CoverImage'
import { PhotoEditor } from '../components/library/PhotoEditor'
import { primaryButtonClass, secondaryButtonClass } from '../components/uiClasses'
import { bookDescription, bookName, bookThumbnail, migratePhotoBook } from '../domain/photoMigration'
import { findBookPlacement } from '../domain/placementInfo'
import { createPlacement } from '../domain/factories'
import type { Book, Category } from '../domain/types'
import { deleteAssetFile } from '../storage/assets'
import { savePhotoFile } from '../storage/photos'
import { useLibraryStore } from '../store/libraryStore'

type SortBy = 'uploaded' | 'name'

export function LibraryPage() {
  const books = useLibraryStore((state) => state.books)
  const categories = useLibraryStore((state) => state.categories)
  const shelves = useLibraryStore((state) => state.shelves)
  const placements = useLibraryStore((state) => state.placements)
  const addBook = useLibraryStore((state) => state.addBook)
  const updateBook = useLibraryStore((state) => state.updateBook)
  const removeBook = useLibraryStore((state) => state.removeBook)
  const addAsset = useLibraryStore((state) => state.addAsset)
  const removeAsset = useLibraryStore((state) => state.removeAsset)
  const addCategory = useLibraryStore((state) => state.addCategory)
  const updateCategory = useLibraryStore((state) => state.updateCategory)
  const removeCategory = useLibraryStore((state) => state.removeCategory)
  const migratePhotoBooks = useLibraryStore((state) => state.migratePhotoBooks)
  const addPlacement = useLibraryStore((state) => state.addPlacement)
  const removePlacement = useLibraryStore((state) => state.removePlacement)
  const arrangeShelfLevel = useLibraryStore((state) => state.arrangeShelfLevel)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortBy>('uploaded')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    migratePhotoBooks()
  }, [migratePhotoBooks])

  const orderedCategories = useMemo(
    () =>
      [...categories].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-CN')),
    [categories],
  )

  const categoryMap = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  )

  const displayBooks = useMemo(() => books.map(migratePhotoBook), [books])

  const placementMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof findBookPlacement>>()
    for (const book of displayBooks) {
      map.set(book.id, findBookPlacement(book.id, placements, shelves))
    }
    return map
  }, [displayBooks, placements, shelves])

  const filteredBooks = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    const result = displayBooks.filter((book) => {
      if (categoryFilter !== 'all' && book.categoryId !== categoryFilter) {
        return false
      }
      if (!keyword) {
        return true
      }
      return [bookName(book), bookDescription(book), ...book.tags]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    })
    return result.sort((a, b) =>
      sortBy === 'name'
        ? bookName(a).localeCompare(bookName(b), 'zh-CN')
        : (b.uploadedAt ?? b.createdAt).localeCompare(a.uploadedAt ?? a.createdAt),
    )
  }, [categoryFilter, displayBooks, search, sortBy])

  async function handleUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) {
      return
    }
    setUploading(true)
    setError('')
    const targetCategory = categoryFilter === 'all' ? null : categoryFilter
    for (const file of files) {
      try {
        const saved = await savePhotoFile(file, targetCategory)
        saved.assets.forEach(addAsset)
        addBook(saved.book)
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : '照片上传失败')
      }
    }
    setUploading(false)
    event.target.value = ''
  }

  async function deleteBookAssets(book: Book): Promise<void> {
    const ids = [book.originalAssetId, book.thumbnailAssetId].filter(
      (id): id is string => Boolean(id),
    )
    for (const id of ids) {
      await deleteAssetFile(id)
      removeAsset(id)
    }
  }

  function handleDeleteBook(id: string): void {
    const book = displayBooks.find((item) => item.id === id)
    if (!book) {
      return
    }
    void deleteBookAssets(book)
    removeBook(id)
    setPhotoEditorOpen(false)
  }

  async function handleReplace(book: Book, file: File): Promise<Book> {
    const saved = await savePhotoFile(file, book.categoryId)
    saved.assets.forEach(addAsset)
    const updated: Book = {
      ...book,
      name: saved.book.name,
      title: saved.book.title,
      originalAssetId: saved.book.originalAssetId,
      thumbnailAssetId: saved.book.thumbnailAssetId,
      coverAssetId: saved.book.thumbnailAssetId ?? null,
      uploadedAt: saved.book.uploadedAt,
      updatedAt: new Date().toISOString(),
    }
    updateBook(book.id, updated)
    await deleteBookAssets(book)
    return updated
  }

  function handleSaveBook(book: Book): void {
    updateBook(book.id, book)
    setPhotoEditorOpen(false)
  }

  function handleSaveCategory(category: Category): void {
    if (editingCategory) {
      updateCategory(editingCategory.id, category)
    } else {
      addCategory(category)
    }
    setCategoryEditorOpen(false)
  }

  /** 从 2D 直接把照片摆放到 3D 书架隔层（自动确保房间与书架存在） */
  function handlePlaceBook(bookId: string, shelfId: string, levelId: string): void {
    const shelf = shelves.find((item) => item.id === shelfId)
    if (!shelf) {
      return
    }
    const room = useLibraryStore.getState().ensureDefaultRoom()
    const placement = createPlacement({
      bookId,
      roomId: shelf.roomId || room.id,
      shelfId,
      levelId,
    })
    addPlacement(placement)
    arrangeShelfLevel(shelfId, levelId)
  }

  /** 从 2D 把照片从书架取下 */
  function handleUnplaceBook(bookId: string): void {
    const placement = placements.find((item) => item.bookId === bookId)
    if (placement) {
      removePlacement(placement.id)
    }
  }

  function handleDeleteCategory(id: string): void {
    removeCategory(id)
    if (categoryFilter === id) {
      setCategoryFilter('all')
    }
    setCategoryEditorOpen(false)
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="note-label">PHOTO SHELF</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight">照片书架</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-muted">
            上传照片后，每张照片都会成为一本书。先在这里管理照片与分类，之后再到 3D 书架上摆放。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/room" className={secondaryButtonClass}>
            <span className="inline-flex items-center gap-2">
              <Boxes size={16} strokeWidth={1.6} />
              进入 3D 书架
            </span>
          </Link>
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => {
              setEditingCategory(null)
              setCategoryEditorOpen(true)
            }}
          >
            <span className="inline-flex items-center gap-2">
              <FolderPlus size={16} strokeWidth={1.6} />
              管理分类
            </span>
          </button>
          <button
            type="button"
            className={primaryButtonClass}
            disabled={uploading}
            onClick={() => uploadRef.current?.click()}
          >
            <span className="inline-flex items-center gap-2">
              <Upload size={16} strokeWidth={1.6} />
              {uploading ? '上传中…' : '上传照片'}
            </span>
          </button>
          <input
            ref={uploadRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={handleUpload}
          />
        </div>
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h3 className="font-display text-lg">分类</h3>
          <span className="note-label">CATEGORIES</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            aria-pressed={categoryFilter === 'all'}
            className={`surface-card min-w-36 shrink-0 p-4 text-left transition-colors ${
              categoryFilter === 'all' ? 'border-accent bg-accent-soft' : 'hover:border-accent'
            }`}
          >
            <p className="font-display text-base">全部照片</p>
            <p className="mt-2 text-xs text-ink-muted">{displayBooks.length} 张</p>
          </button>
          {orderedCategories.map((category) => (
            <div key={category.id} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setCategoryFilter(category.id)}
                aria-pressed={categoryFilter === category.id}
                className={`surface-card min-w-44 p-4 pr-10 text-left transition-colors ${
                  categoryFilter === category.id ? 'border-accent bg-accent-soft' : 'hover:border-accent'
                }`}
                style={{ borderTopColor: category.color }}
              >
                <p className="font-display text-base">{category.name}</p>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-muted">
                  {category.description || '暂无描述'}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {displayBooks.filter((book) => book.categoryId === category.id).length} 张
                </p>
              </button>
              <button
                type="button"
                aria-label={`编辑分类 ${category.name}`}
                className="absolute right-2 top-2 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
                onClick={() => {
                  setEditingCategory(category)
                  setCategoryEditorOpen(true)
                }}
              >
                <Pencil size={14} strokeWidth={1.6} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="surface-card flex flex-wrap items-center gap-3 p-3">
          <label className="relative min-w-56 flex-1">
            <Search
              size={16}
              strokeWidth={1.6}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              aria-label="搜索照片"
              className="w-full rounded-xl border border-line bg-surface py-2 pl-9 pr-3 text-sm outline-none transition-colors focus:border-accent"
              placeholder="搜索名称、描述或标签"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select
            aria-label="照片排序"
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-accent"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortBy)}
          >
            <option value="uploaded">最近上传</option>
            <option value="name">名称</option>
          </select>
        </div>

        <div className="mt-4 flex items-baseline justify-between">
          <h3 className="font-display text-lg">全部照片</h3>
          <span className="note-label">
            {filteredBooks.length} / {displayBooks.length}
          </span>
        </div>

        {displayBooks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="还没有照片"
              description="上传一张照片，它会自动成为一本有厚度的书，之后可以摆放在 3D 书架上。"
              meta="EMPTY PHOTO SHELF"
              action={
                <button
                  type="button"
                  className={primaryButtonClass}
                  onClick={() => uploadRef.current?.click()}
                >
                  上传第一张照片
                </button>
              }
            />
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="没有匹配的照片"
              description="试试更换关键词或分类筛选。"
              meta="NO RESULTS"
              action={
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => {
                    setSearch('')
                    setCategoryFilter('all')
                  }}
                >
                  清除筛选
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBooks.map((book) => (
              <button
                key={book.id}
                type="button"
                onClick={() => {
                  setEditingBook(book)
                  setPhotoEditorOpen(true)
                }}
                className="photo-card surface-card p-3 text-left transition-colors hover:border-accent"
              >
                <CoverImage
                  assetId={bookThumbnail(book)}
                  title={bookName(book)}
                  className="aspect-[4/3] w-full"
                />
                <p className="mt-3 truncate text-sm">{bookName(book)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                  <span>{categoryMap.get(book.categoryId ?? '')?.name ?? '未分类'}</span>
                  <span aria-hidden="true">·</span>
                  <span className={placementMap.get(book.id) ? 'text-accent' : undefined}>
                    {placementMap.get(book.id)
                      ? `${placementMap.get(book.id)?.shelfName} ${placementMap.get(book.id)?.levelName}`
                      : '未摆放'}
                  </span>
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      <PhotoEditor
        open={photoEditorOpen}
        book={editingBook}
        categories={categories}
        shelves={shelves}
        placements={placements}
        onClose={() => setPhotoEditorOpen(false)}
        onSave={handleSaveBook}
        onDelete={handleDeleteBook}
        onReplace={handleReplace}
        onPlace={handlePlaceBook}
        onUnplace={handleUnplaceBook}
      />

      <CategoryEditor
        open={categoryEditorOpen}
        category={editingCategory}
        onClose={() => setCategoryEditorOpen(false)}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
      />
    </section>
  )
}
