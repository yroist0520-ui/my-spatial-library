import { FolderPlus, Plus, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { AlbumShelf } from '../components/library/AlbumShelf'
import { CategoryEditor } from '../components/library/CategoryEditor'
import { CollectionDetail } from '../components/library/CollectionDetail'
import { PhotoEditor } from '../components/library/PhotoEditor'
import { primaryButtonClass, secondaryButtonClass } from '../components/uiClasses'
import { bookDescription, bookName, migratePhotoBook } from '../domain/photoMigration'
import type { Book, Category } from '../domain/types'
import { deleteAssetFile } from '../storage/assets'
import { savePhotoFile } from '../storage/photos'
import { useLibraryStore } from '../store/libraryStore'

type SortBy = 'uploaded' | 'name' | 'manual'

export function LibraryPage() {
  const books = useLibraryStore((state) => state.books)
  const categories = useLibraryStore((state) => state.categories)
  const addBook = useLibraryStore((state) => state.addBook)
  const updateBook = useLibraryStore((state) => state.updateBook)
  const removeBook = useLibraryStore((state) => state.removeBook)
  const addAsset = useLibraryStore((state) => state.addAsset)
  const removeAsset = useLibraryStore((state) => state.removeAsset)
  const addCategory = useLibraryStore((state) => state.addCategory)
  const updateCategory = useLibraryStore((state) => state.updateCategory)
  const removeCategory = useLibraryStore((state) => state.removeCategory)
  const migratePhotoBooks = useLibraryStore((state) => state.migratePhotoBooks)
  const bookOrder = useLibraryStore((state) => state.bookOrder)
  const reorderBooks = useLibraryStore((state) => state.reorderBooks)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [sortBy, setSortBy] = useState<SortBy>('uploaded')
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [photoEditorOpen, setPhotoEditorOpen] = useState(false)
  const [detailIndex, setDetailIndex] = useState<number | null>(null)
  const [detailOrigin, setDetailOrigin] = useState<HTMLElement | null>(null)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryEditorOpen, setCategoryEditorOpen] = useState(false)
  const uploadRef = useRef<HTMLInputElement>(null)
  const location = useLocation()

  function openDetail(book: Book, coverElement: HTMLElement): void {
    const found = filteredBooks.findIndex((item) => item.id === book.id)
    if (found < 0) return
    setDetailOrigin(coverElement)
    setDetailIndex(found)
  }

  function editFromDetail(book: Book): void {
    setDetailIndex(null)
    setEditingBook(book)
    setPhotoEditorOpen(true)
  }

  /** 拖动专辑调整陈列顺序：把某本藏品移动到目标位置 */
  function handleMoveTo(bookId: string, targetIndex: number): void {
    const ids = filteredBooks.map((book) => book.id)
    const from = ids.indexOf(bookId)
    if (from < 0 || targetIndex < 0 || targetIndex >= ids.length || from === targetIndex) {
      return
    }
    const next = [...ids]
    next.splice(from, 1)
    next.splice(targetIndex, 0, bookId)
    reorderBooks(next)
    setSortBy('manual')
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

  useEffect(() => {
    const editId = (location.state as { editBookId?: string } | null)?.editBookId
    if (!editId) return
    const target = displayBooks.find((book) => book.id === editId)
    if (target) {
      setEditingBook(target)
      setPhotoEditorOpen(true)
    }
  }, [location.state, displayBooks])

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

  function handleDeleteCategory(id: string): void {
    removeCategory(id)
    if (categoryFilter === id) {
      setCategoryFilter('all')
    }
    setCategoryEditorOpen(false)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="note-label">THE COLLECTION</p>
          <h2 className="title-cn mt-2 text-4xl sm:text-5xl">收藏馆</h2>
          <p className="mt-2 max-w-xl text-sm leading-7 text-ink-muted">
            {displayBooks.length} 张专辑，像黑胶唱片一样竖立在收藏墙上，沿水平方向展开。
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

        <p className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-[11px] text-ink-muted">
          <span className="label-mixed">
            {categoryFilter === 'all'
              ? '全部'
              : categories.find((item) => item.id === categoryFilter)?.name ?? '分类'}
            · {filteredBooks.length} 张专辑
          </span>
          <span className="hidden font-normal tracking-[0.06em] text-ink-muted/80 sm:inline label-mixed">
            左右拖动浏览 · 长按可排序 · 点击查看详情
          </span>
        </p>

        {displayBooks.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="还没有照片"
              description="上传一张照片，它会自动加入你的收藏，随时可以左右浏览与放大观看。"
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
          <>
            <AlbumShelf
              /* 排序方式切换（含拖动后自动切到手动）不能让陈列重新挂载，
                 否则拖动到一半的指针状态会被清空 */
              key={`${categoryFilter}-${search}`}
              books={filteredBooks}
              onOpen={openDetail}
              onMoveTo={handleMoveTo}
            />
            {/* 陈列收束线：像画册的页码脚注，给整排专辑一个结束的位置 */}
            <div className="mt-2 flex items-center gap-4 px-1">
              <span className="h-px flex-1 bg-line" />
              <span className="note-label whitespace-nowrap">
                <span className="count-num text-[13px] tracking-[0.12em]">
                  {String(filteredBooks.length).padStart(2, '0')}
                </span>
                <span className="ml-2">Albums</span>
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>
          </>
        )}
      </div>

      {detailIndex !== null ? <CollectionDetail
        books={filteredBooks}
        index={detailIndex}
        categoryOf={(book) => categories.find((item) => item.id === book.categoryId)}
        origin={detailOrigin}
        onClose={() => {
          setDetailIndex(null)
          setDetailOrigin(null)
        }}
        onIndexChange={setDetailIndex}
        onEdit={editFromDetail}
      /> : null}

      <PhotoEditor
        open={photoEditorOpen}
        book={editingBook}
        categories={categories}
        onClose={() => setPhotoEditorOpen(false)}
        onSave={handleSaveBook}
        onDelete={handleDeleteBook}
        onReplace={handleReplace}
      />

      <CategoryEditor
        open={categoryEditorOpen}
        category={editingCategory}
        onClose={() => setCategoryEditorOpen(false)}
        onSave={handleSaveCategory}
        onDelete={handleDeleteCategory}
        onAssetReady={addAsset}
      />
    </section>
  )
}
