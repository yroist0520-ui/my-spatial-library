import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Pencil, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  bookDescription,
  bookName,
  bookOriginal,
  bookThumbnail,
} from '../../domain/photoMigration'
import type { Book, Category } from '../../domain/types'
import { preloadAsset, useAssetUrl } from '../../hooks/useAssetUrl'
import { getTheme } from '../../domain/theme'
import { useLibraryStore } from '../../store/libraryStore'

interface CollectionDetailProps {
  books: Book[]
  index: number
  categoryOf: (book: Book) => Category | undefined
  origin: HTMLElement | null
  onClose: () => void
  onIndexChange: (index: number) => void
  onEdit: (book: Book) => void
}

type Phase = 'entering' | 'open' | 'leaving'

function DetailImage({ book }: { book: Book }) {
  const thumbUrl = useAssetUrl(bookThumbnail(book))
  const originalUrl = useAssetUrl(bookOriginal(book))
  const [originalReady, setOriginalReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [zoom, setZoom] = useState(false)
  const [zoomOrigin, setZoomOrigin] = useState('50% 50%')

  useEffect(() => {
    setOriginalReady(false)
    setFailed(false)
    setZoom(false)
  }, [book.id])

  /** 双击在指针位置放大查看高清细节；再次双击恢复 */
  const handleDoubleClick = (event: React.MouseEvent): void => {
    if (!zoom) {
      const rect = event.currentTarget.getBoundingClientRect()
      const x = rect.width > 0 ? ((event.clientX - rect.left) / rect.width) * 100 : 50
      const y = rect.height > 0 ? ((event.clientY - rect.top) / rect.height) * 100 : 50
      setZoomOrigin(`${x}% ${y}%`)
    }
    setZoom((current) => !current)
  }

  return (
    <div
      className="relative mx-auto flex w-full max-w-[760px] items-center justify-center overflow-hidden bg-black/30 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]"
      onDoubleClick={handleDoubleClick}
    >
      {/* 用缩略图撑出原始宽高比，避免固定比例造成留白 */}
      <div
        className="relative transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
        style={{
          transform: zoom ? 'scale(2.2)' : 'scale(1)',
          transformOrigin: zoomOrigin,
          cursor: zoom ? 'zoom-out' : 'zoom-in',
        }}
      >
        {thumbUrl ? (
          <img
            src={thumbUrl}
            alt={bookName(book)}
            className="block max-h-[72vh] w-full object-contain"
            draggable={false}
          />
        ) : (
          <div className="flex h-80 items-center justify-center">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/25 border-t-white/80" />
          </div>
        )}
        {originalUrl ? (
          <img
            src={originalUrl}
            alt=""
            aria-hidden="true"
            onLoad={() => setOriginalReady(true)}
            onError={() => setFailed(true)}
            className={`absolute inset-0 block max-h-[72vh] h-full w-full object-contain transition-opacity duration-500 ease-out ${
              originalReady ? 'opacity-100' : 'opacity-0'
            }`}
            draggable={false}
          />
        ) : null}
      </div>

      {failed ? (
        <div className="bg-black/70 px-4 py-2 text-center text-xs text-white/80">
          高清原图加载失败，显示的是预览图
        </div>
      ) : null}
    </div>
  )
}

/**
 * 沉浸式藏品详情：
 * 首次打开用 FLIP 从书架原位连续放大到中心；详情内可左右切换图片，
 * 切换只替换内容不重放 FLIP；关闭时回归到当前那张卡片的原始位置。
 */
export function CollectionDetail({
  books,
  index,
  categoryOf,
  origin,
  onClose,
  onIndexChange,
  onEdit,
}: CollectionDetailProps) {
  const [phase, setPhase] = useState<Phase>('entering')
  const coverRef = useRef<HTMLDivElement>(null)
  const originRectRef = useRef<DOMRect | null>(null)
  const originTiltRef = useRef(0)
  const touchStart = useRef<number | null>(null)
  const themeId = useLibraryStore((state) => state.themeId)
  const theme = getTheme(themeId)

  const book = books[index] ?? null
  const mounted = Boolean(book)

  /** 读取陈列页写在该专辑上的转角，让放大动画带着原来的朝向一起转正 */
  const readTilt = useCallback((element: HTMLElement | null): number => {
    if (!element) return 0
    const raw = getComputedStyle(element).getPropertyValue('--shelf-angle').trim()
    const value = Number.parseFloat(raw)
    return Number.isFinite(value) ? value : 0
  }, [])

  // 首次打开：记录入口卡片位置与朝向，双帧后触发 FLIP 到中心
  useLayoutEffect(() => {
    if (!mounted) return
    originRectRef.current = origin?.getBoundingClientRect() ?? null
    originTiltRef.current = readTilt(origin)
    setPhase('entering')
    const first = requestAnimationFrame(() => {
      requestAnimationFrame(() => setPhase('open'))
    })
    return () => cancelAnimationFrame(first)
  }, [mounted, origin, readTilt])

  // 相邻原图预加载
  useEffect(() => {
    if (!book) return
    const prev = books[index - 1]
    const next = books[index + 1]
    preloadAsset(prev ? bookOriginal(prev) : null)
    preloadAsset(next ? bookOriginal(next) : null)
  }, [book, index, books])

  const goPrev = useCallback(() => {
    if (index > 0) onIndexChange(index - 1)
  }, [index, onIndexChange])

  const goNext = useCallback(() => {
    if (index < books.length - 1) onIndexChange(index + 1)
  }, [index, books.length, onIndexChange])

  const requestClose = useCallback(() => {
    // 切换过图片后，回归目标改为当前图片对应的卡片
    const currentCard = document.querySelector<HTMLElement>(`[data-photo-id="${book?.id ?? ''}"]`)
    const target = currentCard ?? origin
    originRectRef.current = target?.getBoundingClientRect() ?? null
    originTiltRef.current = readTilt(target)
    setPhase('leaving')
  }, [book, origin, readTilt])

  // 关闭动画结束后卸载详情。onClose 可能是 inline 函数，用 ref 固定避免 timer 反复重置。
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (phase !== 'leaving') return
    const timer = window.setTimeout(() => onCloseRef.current(), 460)
    return () => window.clearTimeout(timer)
  }, [phase])

  useEffect(() => {
    if (!mounted) return
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') requestClose()
      else if (event.key === 'ArrowLeft') goPrev()
      else if (event.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mounted, requestClose, goPrev, goNext])

  // FLIP：仅在进入/离开阶段计算位移，open 阶段回到自然位置
  let flipStyle: React.CSSProperties = {}
  if (phase !== 'open' && originRectRef.current && coverRef.current) {
    const target = coverRef.current.getBoundingClientRect()
    const source = originRectRef.current
    if (target.width > 0 && target.height > 0) {
      const dx = source.left + source.width / 2 - (target.left + target.width / 2)
      const dy = source.top + source.height / 2 - (target.top + target.height / 2)
      const scale = Math.min(source.width / target.width, source.height / target.height)
      flipStyle = {
        // 带上陈列时的转角：封面从原来的朝向转正，同时连续放大
        transform: `perspective(1400px) translate(${dx}px, ${dy}px) scale(${scale}) rotateY(${originTiltRef.current.toFixed(2)}deg)`,
        opacity: phase === 'entering' ? 0.75 : 0.5,
      }
    }
  }

  if (!book) return null

  const category = categoryOf(book)
  const backdropVisible = phase === 'open'

  return createPortal(
    <div
      className="detail-stage fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`藏品详情 ${bookName(book)}`}
      style={{
        background: theme.dark ? 'rgb(14 15 18 / 0.95)' : 'rgb(20 21 24 / 0.94)',
        opacity: phase === 'leaving' ? 0 : 1,
        transition: 'opacity 380ms ease',
      }}
      onTouchStart={(event) => {
        touchStart.current = event.touches[0]?.clientX ?? null
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return
        const delta = (event.changedTouches[0]?.clientX ?? 0) - touchStart.current
        if (delta > 50) goPrev()
        else if (delta < -50) goNext()
        touchStart.current = null
      }}
    >
      <div
        className={`detail-backdrop absolute inset-0 ${backdropVisible ? 'detail-backdrop-visible' : ''}`}
        onClick={requestClose}
        aria-hidden="true"
      />

      <button
        type="button"
        aria-label="关闭详情"
        onClick={requestClose}
        className="detail-chrome absolute right-5 top-5 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur transition-colors hover:bg-black/40 sm:right-8 sm:top-8"
      >
        <X size={18} strokeWidth={1.6} />
      </button>

      <button
        type="button"
        aria-label="上一张"
        onClick={goPrev}
        disabled={index === 0}
        className="detail-nav absolute left-4 top-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur transition-all hover:bg-black/40 disabled:opacity-0 sm:left-8"
      >
        <ChevronLeft size={20} strokeWidth={1.6} />
      </button>
      <button
        type="button"
        aria-label="下一张"
        onClick={goNext}
        disabled={index === books.length - 1}
        className="detail-nav absolute right-4 top-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur transition-all hover:bg-black/40 disabled:opacity-0 sm:right-8"
      >
        <ChevronRight size={20} strokeWidth={1.6} />
      </button>

      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-8 px-6 py-16 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:gap-14">
        <div className="flex justify-center">
          <div
            ref={coverRef}
            className="detail-cover relative w-full max-w-[540px] origin-center"
            style={{
              ...flipStyle,
              transition:
                phase === 'open'
                  ? 'transform 620ms cubic-bezier(0.22,1,0.36,1), opacity 420ms ease'
                  : phase === 'leaving'
                    ? 'transform 420ms cubic-bezier(0.32,0,0.28,1), opacity 300ms ease'
                    : 'none',
            }}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={book.id}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              >
                <DetailImage book={book} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        <div className="text-white">
          <AnimatePresence mode="wait">
            <motion.div
              key={book.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="label-mixed !text-white/60">{category?.name ?? 'COLLECTION'}</p>
              <h2 className="title-cn mt-4 text-4xl leading-tight sm:text-5xl">
                {bookName(book)}
              </h2>
              <p className="mt-6 max-w-md text-sm leading-7 text-white/75">
                {bookDescription(book) || '一张被珍藏的影像，安静地躺在你的收藏里。'}
              </p>
              {book.note ? (
                <p className="mt-4 max-w-md border-l border-white/20 pl-4 text-xs leading-6 text-white/55">
                  {book.note}
                </p>
              ) : null}

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/55">
                <span>上传于 {new Date(book.uploadedAt ?? book.createdAt).toLocaleDateString('zh-CN')}</span>
                {book.tags.length > 0 ? <span>{book.tags.join(' · ')}</span> : null}
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onEdit(book)}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm text-white backdrop-blur transition-colors hover:bg-white/20"
                >
                  <Pencil size={15} strokeWidth={1.6} />
                  编辑藏品
                </button>
                <button
                  type="button"
                  onClick={requestClose}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-white/70 transition-colors hover:text-white"
                >
                  <ArrowLeft size={15} strokeWidth={1.6} />
                  返回浏览
                </button>
              </div>

              <div className="mt-8 flex items-center gap-4 text-white/70 md:hidden">
                <button type="button" onClick={goPrev} disabled={index === 0} className="disabled:opacity-30">
                  <ArrowLeft size={20} />
                </button>
                <span className="font-latin text-xs tabular-nums">{index + 1} / {books.length}</span>
                <button type="button" onClick={goNext} disabled={index === books.length - 1} className="disabled:opacity-30">
                  <ArrowRight size={20} />
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>,
    document.body,
  )
}
