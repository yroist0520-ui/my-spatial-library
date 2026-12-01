import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  bookAspect,
  bookName,
  bookOriginal,
  bookSpineColor,
  bookThickness,
  bookThumbnail,
} from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { preloadAsset, useAssetUrl } from '../../hooks/useAssetUrl'
import { useLibraryStore } from '../../store/libraryStore'

interface PhotoCarouselProps {
  books: Book[]
  onOpen?: (book: Book, coverElement: HTMLElement) => void
  /** 用于分类切换时触发轨道重播入场动画 */
  trackKey?: string
}

interface SlideProps {
  book: Book
  onOpen?: (book: Book, coverElement: HTMLElement) => void
}

/** 由书籍厚度参数换算 3D 书脊深度（px），限制在自然范围内 */
function spineDepth(thickness: number): number {
  const t = Math.max(0.12, Math.min(0.26, thickness))
  return Math.round(14 + (t - 0.12) * 170)
}

/** 缺省宽高比：元数据缺失时的占位比例，图片加载后立即按真实比例回填 */
const FALLBACK_ASPECT = 1.25

function PhotoSlide({ book, onOpen }: SlideProps) {
  const coverRef = useRef<HTMLButtonElement>(null)
  const thumbUrl = useAssetUrl(bookThumbnail(book))
  const originalUrl = useAssetUrl(bookOriginal(book))
  const [originalReady, setOriginalReady] = useState(false)
  const [aspect, setAspect] = useState<number | null>(() => bookAspect(book))
  const depth = spineDepth(bookThickness(book))
  const spineColor = bookSpineColor(book)
  const spineText = book.spineText?.trim() || bookName(book)
  const spineLabel = spineText.slice(0, 6)

  /** 首次加载时从图片真实尺寸回填宽高比，并持久化到藏品数据 */
  const handleNaturalSize = (img: HTMLImageElement): void => {
    if (!img.naturalWidth || !img.naturalHeight) return
    setAspect((current) => current ?? img.naturalWidth / img.naturalHeight)
    if (!book.width || !book.height) {
      useLibraryStore.getState().updateBook(book.id, {
        width: img.naturalWidth,
        height: img.naturalHeight,
      })
    }
  }

  useEffect(() => {
    setOriginalReady(false)
  }, [book.id])

  const bookVars = {
    '--book-aspect': String(aspect ?? FALLBACK_ASPECT),
    '--book-depth': `${depth}px`,
    '--book-spine-color': spineColor,
  } as React.CSSProperties

  return (
    <div className="photo-slide" style={bookVars}>
      <div className="photo-slide-book">
        <button
          type="button"
          ref={coverRef}
          data-photo-id={book.id}
          aria-label={`查看藏品 ${bookName(book)}`}
          onClick={() => {
            if (coverRef.current) {
              onOpen?.(book, coverRef.current)
            }
          }}
          className="photo-slide-cover group relative block overflow-hidden bg-surface-raised shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08),0_18px_50px_-20px_rgba(0,0,0,0.45)]"
        >
          {/* 缩略图作为低清占位，快速撑出真实比例 */}
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={bookName(book)}
              draggable={false}
              onLoad={(event) => handleNaturalSize(event.currentTarget)}
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : null}
          {/* 高清原图：加载完成后淡入替换占位图，绝不放大低清缩略图 */}
          {originalUrl ? (
            <img
              src={originalUrl}
              alt={bookName(book)}
              draggable={false}
              onLoad={(event) => {
                handleNaturalSize(event.currentTarget)
                setOriginalReady(true)
              }}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out ${
                originalReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null}
          {!originalUrl && !thumbUrl ? (
            <div className="flex h-full w-full items-center justify-center">
              <span className="font-display text-3xl text-ink-muted">{bookName(book).slice(0, 2)}</span>
            </div>
          ) : null}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-4 text-left text-sm text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            {bookName(book)}
          </span>
        </button>
        {/* 书脊侧面：封面旋转时自然露出，颜色/文字随书籍自定义 */}
        <div className="book3d-spine book3d-spine-left" aria-hidden="true">
          <span>{spineLabel}</span>
        </div>
        <div className="book3d-spine book3d-spine-right" aria-hidden="true">
          <span>{spineLabel}</span>
        </div>
      </div>
    </div>
  )
}

/**
 * 横向图片浏览轨道：像浏览收藏品一样左右翻阅。
 * 封面墙式立体呈现——两侧照片像黑胶唱片封面一样向中心透视旋转，
 * 拖动过程中角度随位置连续变化；支持鼠标拖动、触屏手势、滚轮、按钮与方向键。
 */
export function PhotoCarousel({ books, onOpen, trackKey = 'all' }: PhotoCarouselProps) {
  // 小收藏集复制一份滑块再喂给 Embla：2~3 张图（或超宽屏）时轨道总宽不足，
  // Embla 会静默停用 loop，导致第一张/最后一张的某一侧候选消失。
  // 复制后 loop 始终可用，边界处左侧显示最后一张、右侧显示第一张。
  // 单张图不复制、不显示虚假候选，居中展示主图即可。
  const renderBooks =
    books.length === 1 || books.length > 3 ? books : [...books, ...books]
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'center',
    containScroll: false,
    loop: books.length >= 2,
    skipSnaps: false,
    duration: 26,
  })
  const [selected, setSelected] = useState(0)
  const selectedBookIndex = selected % books.length
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)
  const wheelLock = useRef(0)
  const dragStart = useRef<{ x: number; y: number } | null>(null)
  const dragged = useRef(false)

  const handlePointerDown = useCallback((event: React.PointerEvent): void => {
    dragStart.current = { x: event.clientX, y: event.clientY }
    dragged.current = false
  }, [])

  const handlePointerMove = useCallback((event: React.PointerEvent): void => {
    if (!dragStart.current) return
    const dx = Math.abs(event.clientX - dragStart.current.x)
    const dy = Math.abs(event.clientY - dragStart.current.y)
    if (dx > 8 || dy > 8) dragged.current = true
  }, [])

  const suppressClickIfDragged = useCallback((event: React.MouseEvent): void => {
    if (dragged.current) {
      event.stopPropagation()
      event.preventDefault()
      dragged.current = false
    }
  }, [])

  /**
   * 立体封面墙核心：把每张滑块相对视口中心的距离写入 CSS 变量，
   * 由 CSS 换算成 rotateY / translateZ / 缩放 / 亮度，随拖动逐帧连续变化。
   */
  const updateSlidePositions = useCallback((): void => {
    if (!emblaApi) return
    const rootNode = emblaApi.rootNode()
    const viewRect = rootNode.getBoundingClientRect()
    const viewWidth = viewRect.width || 1
    const viewCenter = viewRect.left + viewWidth / 2
    const nodes = emblaApi.slideNodes()
    nodes.forEach((node) => {
      const rect = node.getBoundingClientRect()
      const slideWidth = rect.width || 1
      // 以「滑块宽度 + 间距」为步长归一化，相邻滑块 ≈ ±1
      const center = rect.left + slideWidth / 2 - viewCenter
      const gap = viewWidth > 1024 ? 30 : viewWidth > 640 ? 20 : 14
      const stride = slideWidth + gap
      const offset = Math.max(-1.35, Math.min(1.35, center / stride))
      const abs = Math.abs(offset)
      const depth = Math.min(abs, 1.2)
      node.style.setProperty('--slide-offset', offset.toFixed(4))
      node.style.setProperty('--slide-scale', (1 - depth * 0.1).toFixed(4))
      // 候选图保持足够可辨认：透明度与亮度衰减克制一些
      node.style.setProperty('--slide-opacity', (1 - depth * 0.24).toFixed(4))
      node.style.setProperty('--slide-brightness', (1 - depth * 0.18).toFixed(4))
      node.style.setProperty('--slide-saturate', (1 - depth * 0.14).toFixed(4))
    })
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return
    const onSelect = (): void => {
      setSelected(emblaApi.selectedScrollSnap())
      setCanPrev(emblaApi.canScrollPrev())
      setCanNext(emblaApi.canScrollNext())
    }
    onSelect()
    emblaApi.on('select', onSelect)
    emblaApi.on('reInit', onSelect)
    return () => {
      emblaApi.off('select', onSelect)
      emblaApi.off('reInit', onSelect)
    }
  }, [emblaApi])

  // 立体角度随滚动/拖动逐帧更新；resize 与初始化后同步一次
  useEffect(() => {
    if (!emblaApi) return
    const update = (): void => updateSlidePositions()
    update()
    emblaApi.on('scroll', update)
    emblaApi.on('settle', update)
    emblaApi.on('reInit', update)
    window.addEventListener('resize', update)
    return () => {
      emblaApi.off('scroll', update)
      emblaApi.off('settle', update)
      emblaApi.off('reInit', update)
      window.removeEventListener('resize', update)
    }
  }, [emblaApi, updateSlidePositions])

  // 预加载相邻候选图的高清原图：切换时立即可见，不重复下载（Blob 有模块级缓存）
  useEffect(() => {
    if (books.length === 0) return
    const prev = books[(selected - 1 + books.length) % books.length]
    const next = books[(selected + 1) % books.length]
    preloadAsset(bookOriginal(prev))
    preloadAsset(bookOriginal(next))
  }, [books, selected])

  useEffect(() => {
    emblaApi?.scrollTo(0, true)
    // 分类切换后等布局稳定再同步一次立体角度
    requestAnimationFrame(updateSlidePositions)
  }, [trackKey, emblaApi, updateSlidePositions])

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])

  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        scrollPrev()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        scrollNext()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [scrollPrev, scrollNext])

  const handleWheel = useCallback(
    (event: React.WheelEvent): void => {
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY
      if (Math.abs(delta) < 12) return
      const now = Date.now()
      if (now - wheelLock.current < 420) return
      wheelLock.current = now
      if (delta > 0) scrollNext()
      else scrollPrev()
    },
    [scrollNext, scrollPrev],
  )

  if (books.length === 0) {
    return null
  }

  return (
    <div className="photo-carousel relative">
      <div
        className="photo-carousel-viewport"
        ref={emblaRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onClickCapture={suppressClickIfDragged}
      >
        <div className="photo-carousel-container">
          {renderBooks.map((book, index) => (
            <div
              className="photo-carousel-slide"
              key={`${book.id}-${index}`}
              style={books.length === 1 ? { flex: '0 0 80%' } : undefined}
            >
              <PhotoSlide book={book} onOpen={onOpen} />
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-label="上一张"
        onClick={scrollPrev}
        disabled={!canPrev}
        className="photo-carousel-nav photo-carousel-nav-prev"
      >
        <ChevronLeft size={20} strokeWidth={1.6} />
      </button>
      <button
        type="button"
        aria-label="下一张"
        onClick={scrollNext}
        disabled={!canNext}
        className="photo-carousel-nav photo-carousel-nav-next"
      >
        <ChevronRight size={20} strokeWidth={1.6} />
      </button>

      {books.length > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3">
          <span className="note-label tabular-nums">
            {String(selectedBookIndex + 1).padStart(2, '0')} / {String(books.length).padStart(2, '0')}
          </span>
          <div className="flex gap-1.5">
            {books.slice(0, Math.min(books.length, 12)).map((book, index) => (
              <button
                key={book.id}
                type="button"
                aria-label={`跳转到第 ${index + 1} 张`}
                onClick={() => emblaApi?.scrollTo(index)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  index === selectedBookIndex ? 'w-6 bg-accent' : 'w-1.5 bg-line hover:bg-ink-muted'
                }`}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
