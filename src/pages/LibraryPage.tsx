import { Boxes, FolderPlus, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { CategoryEditor } from '../components/library/CategoryEditor'
import { CollectionDetail } from '../components/library/CollectionDetail'
import { CollectibleCard } from '../components/library/CollectibleCard'
import { PhotoEditor } from '../components/library/PhotoEditor'
import { primaryButtonClass, secondaryButtonClass } from '../components/uiClasses'
import { bookDescription, bookName, migratePhotoBook } from '../domain/photoMigration'
import { createPlacement } from '../domain/factories'
import type { Book, Category } from '../domain/types'
import { deleteAssetFile } from '../storage/assets'
import { savePhotoFile } from '../storage/photos'
import { useLibraryStore } from '../store/libraryStore'

type SortBy = 'uploaded' | 'name' | 'manual'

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
  const bookOrder = useLibraryStore((state) => state.bookOrder)
  const reorderBooks = useLibraryStore((state) => state.reorderBooks)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortBy>('uploaded')
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false)
  const [detailBook, setDetailBook] = useState<Book | null>(null)
  const [detailOrigin, setDetailOrigin] = useState<HTMLElement | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)

  function openDetail(book: Book, coverElement: HTMLElement): void {
    setDetailOrigin(coverElement)
    setDetailBook(book)
  }

  function editFromDetail(book: Book): void {
    setDetailBook(null)
    setEditingBook(book)
    setPhotoEditorOpen(true)
  }

  /** 拖动藏品到另一本之上：交换两者在手动排序中的位置 */
  function handleDropOn(targetId: string): void {
    if (!draggingId || draggingId === targetId) {
      setDraggingId(null)
      setDropTargetId(null)
      return
    }
    const ids = filteredBooks.map((book) => book.id)
    const from = ids.indexOf(draggingId)
    const to = ids.indexOf(targetId)
    if (from >= 0 && to >= 0) {
      const next = [...ids]
      next.splice(to, 0, next.splice(from, 1)[0])
      reorderBooks(next)
      setSortBy('manual')
    }
    setDraggingId(null)
    setDropTargetId(null)
  }

  useEffect(() => {
    migratePhotoBooks()
  }, [migratePhotoBooks])

  const orderedCategories = useMemo(
    () =>
      [...categories].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-CN')),
    [categories],
  )

  const displayBooks = useMemo(() => books.map(migratePhotoBook), [books])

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
    return result.sort((a, b) => {
      if (sortBy === 'manual') {
        const ai = bookOrder.indexOf(a.id)
        const bi = bookOrder.indexOf(b.id)
        if (ai !== -1 || bi !== -1) {
          if (ai === -1) return 1
          if (bi === -1) return -1
          return ai - bi
        }
      }
      return sortBy === 'name'
        ? bookName(a).localeCompare(bookName(b), 'zh-CN')
        : (b.uploadedAt ?? b.createdAt).localeCompare(a.uploadedAt ?? a.createdAt)
    })
  }, [categoryFilter, displayBooks, search, sortBy, bookOrder])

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
          <p className="note-label">YOUR COLLECTION</p>
          <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">藏书</h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-muted">
            {displayBooks.length} 件藏品，安静地陈列在你的书架上。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:border-accent hover:text-ink"
            aria-label="新建分类"
            title="新建分类"
            onClick={() => {
              setEditingCategory(null)
              setCategoryEditorOpen(true)
            }}
          >
            <FolderPlus size={16} strokeWidth={1.6} />
          </button>
          <Link
            to="/room"
            className="flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink"
          >
            <Boxes size={16} strokeWidth={1.6} />
            3D 书架
          </Link>
          <button
            type="button"
            className={primaryButtonClass}
            disabled={uploading}
            onClick={() => uploadRef.current?.click()}
          >
            <span className="inline-flex items-center gap-2">
              <Plus size={16} strokeWidth={1.8} />
              {uploading ? '上传中…' : '添加藏品'}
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

      {/* 分类：轻量标签，简洁不喧宾夺主 */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          aria-pressed={categoryFilter === 'all'}
          className={`rounded-full border px-4 py-1.5 text-xs transition-all duration-300 ${
            categoryFilter === 'all'
              ? 'border-accent bg-accent text-white'
              : 'border-line text-ink-muted hover:border-accent hover:text-ink'
          }`}
        >
          全部
        </button>
        {orderedCategories.map((category) => {
          const active = categoryFilter === category.id
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setCategoryFilter(category.id)}
              aria-pressed={active}
              className={`group flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs transition-all duration-300 ${
                active
                  ? 'border-transparent text-white'
                  : 'border-line text-ink-muted hover:border-accent hover:text-ink'
              }`}
              style={active ? { backgroundColor: category.color } : undefined}
            >
              <span
                className="h-1.5 w-1.5 rounded-full transition-transform duration-300 group-hover:scale-125"
                style={{ backgroundColor: active ? 'rgba(255,255,255,0.9)' : category.color }}
              />
              {category.name}
            </button>
          )
        })}
      </div>

      <div>
        {/* 轻量检索：细线输入，不抢藏品视觉 */}
        <div className="flex items-center justify-between gap-4">
          <label className="relative w-full max-w-xs">
            <Search
              size={15}
              strokeWidth={1.6}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              aria-label="搜索藏品"
              className="w-full border-0 border-b border-line bg-transparent py-2 pl-6 pr-2 text-sm outline-none transition-colors focus:border-accent"
              placeholder="搜索藏品…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <select
            aria-label="藏品排序"
            className="shrink-0 border-0 border-b border-line bg-transparent py-2 text-xs text-ink-muted outline-none transition-colors focus:border-accent"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortBy)}
          >
            <option value="uploaded">最近收藏</option>
            <option value="name">按名称</option>
            <option value="manual">手动排序</option>
          </select>
        </div>

        <p className="mt-4 text-[11px] text-ink-muted">
          拖动藏品可调整陈列顺序 · 点击查看藏品详情
        </p>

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
          <div
            key={`${categoryFilter}-${sortBy}-${search}`}
            className="collectible-shelf mt-8 grid grid-cols-2 gap-x-5 gap-y-10 pb-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
          >
            {filteredBooks.map((book, index) => (
              <CollectibleCard
                key={book.id}
                book={book}
                index={index}
                onOpen={openDetail}
                dragging={draggingId === book.id}
                dropTarget={dropTargetId === book.id && draggingId !== book.id}
                onDragStart={setDraggingId}
                onDragEnd={() => {
                  setDraggingId(null)
                  setDropTargetId(null)
                }}
                onDragOver={setDropTargetId}
                onDrop={handleDropOn}
              />
            ))}
          </div>
        )}
      </div>

      <CollectionDetail
        book={detailBook}
        category={detailBook ? categories.find((item) => item.id === detailBook.categoryId) : undefined}
        origin={detailOrigin}
        onClose={() => {
          setDetailBook(null)
          setDetailOrigin(null)
        }}
        onEdit={editFromDetail}
      />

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
