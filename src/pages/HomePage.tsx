import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, LayoutGrid } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { CollectionDetail } from '../components/library/CollectionDetail'
import { PhotoCarousel } from '../components/library/PhotoCarousel'
import { migratePhotoBook } from '../domain/photoMigration'
import { usePhotoUpload } from '../hooks/usePhotoUpload'
import { useLibraryStore } from '../store/libraryStore'

export function HomePage() {
  const books = useLibraryStore((state) => state.books)
  const categories = useLibraryStore((state) => state.categories)
  const addBook = useLibraryStore((state) => state.addBook)
  const addAsset = useLibraryStore((state) => state.addAsset)

  const [activeCategory, setActiveCategory] = useState('all')
  const [detailIndex, setDetailIndex] = useState<number | null>(null)
  const [detailOrigin, setDetailOrigin] = useState<HTMLElement | null>(null)
  const navigate = useNavigate()

  const upload = usePhotoUpload({
    categoryId: activeCategory === 'all' ? null : activeCategory,
    onAsset: addAsset,
    onBook: addBook,
    onComplete: () => setActiveCategory('all'),
  })

  const displayBooks = useMemo(() => books.map(migratePhotoBook), [books])

  const visibleBooks = useMemo(() => {
    if (activeCategory === 'all') return displayBooks
    return displayBooks.filter((book) => book.categoryId === activeCategory)
  }, [activeCategory, displayBooks])

  const orderedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'zh-CN')),
    [categories],
  )

  function openDetail(book: (typeof books)[number], cover: HTMLElement): void {
    const found = visibleBooks.findIndex((item) => item.id === book.id)
    if (found < 0) return
    setDetailOrigin(cover)
    setDetailIndex(found)
  }

  return (
    <div {...upload.dropHandlers} className="relative space-y-8">
      {upload.dragging ? (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-accent-soft/90 backdrop-blur-sm">
          <div className="text-center">
            <ImagePlus size={32} className="mx-auto text-accent" strokeWidth={1.4} />
            <p className="mt-3 font-display text-xl">松手添加照片</p>
            <p className="mt-1 text-xs text-ink-muted">支持 JPG、PNG、WEBP</p>
          </div>
        </div>
      ) : null}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="note-label">YOUR COLLECTION</p>
          <h1 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">我的收藏</h1>
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-muted">
            左右滑动浏览照片，点击任意一张，进入它的细节。
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/library"
            className="flex h-10 items-center gap-2 rounded-xl border border-line px-3 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink"
          >
            <LayoutGrid size={16} strokeWidth={1.6} />
            整理收藏
          </Link>
          <button
            type="button"
            disabled={upload.uploading}
            onClick={upload.openPicker}
            className="flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-xs text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            <ImagePlus size={16} strokeWidth={1.6} />
            {upload.uploading ? `上传中 ${upload.progress.done}/${upload.progress.total}` : '添加照片'}
          </button>
          {upload.input}
        </div>
      </section>

      {upload.uploading ? (
        <div className="h-1 w-full overflow-hidden rounded-full bg-line">
          <motion.div
            className="h-full bg-accent"
            animate={{ width: `${(upload.progress.done / Math.max(1, upload.progress.total)) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      ) : null}

      {upload.error ? <p className="text-sm text-red-700">{upload.error}</p> : null}

      <section className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveCategory('all')}
          aria-pressed={activeCategory === 'all'}
          className={`rounded-full border px-4 py-1.5 text-xs transition-all duration-300 ${
            activeCategory === 'all'
              ? 'border-accent bg-accent text-white'
              : 'border-line text-ink-muted hover:border-accent hover:text-ink'
          }`}
        >
          全部 · {displayBooks.length}
        </button>
        {orderedCategories.map((category) => {
          const active = activeCategory === category.id
          return (
            <button
              key={category.id}
              type="button"
              onClick={() => setActiveCategory(category.id)}
              aria-pressed={active}
              className={`rounded-full border px-4 py-1.5 text-xs transition-all duration-300 ${
                active ? 'border-transparent text-white' : 'border-line text-ink-muted hover:border-accent hover:text-ink'
              }`}
              style={active ? { backgroundColor: category.color } : undefined}
            >
              {category.name}
            </button>
          )
        })}
      </section>

      {books.length === 0 ? (
        <EmptyState
          title="收藏从这里开始"
          description="上传第一张照片，它会自动加入你的收藏，之后就能左右滑动浏览。"
          meta="EMPTY COLLECTION"
          action={
            <button
              type="button"
              className="flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-xs text-white hover:opacity-90"
              onClick={upload.openPicker}
            >
              <ImagePlus size={16} strokeWidth={1.6} />
              添加第一张照片
            </button>
          }
        />
      ) : visibleBooks.length === 0 ? (
        <EmptyState
          title="这个分类还没有照片"
          description="切换到其他分类，或添加照片到这个分类。"
          meta="EMPTY CATEGORY"
          action={
            <button
              type="button"
              className="rounded-xl border border-line px-4 py-2 text-xs hover:border-accent"
              onClick={() => setActiveCategory('all')}
            >
              查看全部
            </button>
          }
        />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          >
            <PhotoCarousel
              books={visibleBooks}
              onOpen={openDetail}
              trackKey={`${activeCategory}-${visibleBooks.length}`}
            />
          </motion.div>
        </AnimatePresence>
      )}

      <p className="text-center text-[11px] text-ink-muted">
        拖动 · 滚轮 · 方向键 均可浏览 · {displayBooks.length} 张照片
      </p>

      {detailIndex !== null ? <CollectionDetail
        books={visibleBooks}
        index={detailIndex}
        categoryOf={(book) => categories.find((item) => item.id === book.categoryId)}
        origin={detailOrigin}
        onClose={() => {
          setDetailIndex(null)
          setDetailOrigin(null)
        }}
        onIndexChange={setDetailIndex}
        onEdit={(book) => {
          setDetailIndex(null)
          navigate('/library', { state: { editBookId: book.id } })
        }}
      /> : null}
    </div>
  )
}
