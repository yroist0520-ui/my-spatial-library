import useEmblaCarousel from 'embla-carousel-react'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { bookName, bookThumbnail } from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { useAssetUrl } from '../../hooks/useAssetUrl'

interface PhotoCarouselProps {
  books: Book[]
  onOpen?: (book: Book, coverElement: HTMLElement) => void
  /** 用于分类切换时触发轨道重播入场动画 */
  trackKey?: string
}

interface SlideProps {
  book: Book
  active: boolean
  onOpen?: (book: Book, coverElement: HTMLElement) => void
}

function PhotoSlide({ book, active, onOpen }: SlideProps) {
  const coverRef = useRef<HTMLButtonElement>(null)
  const url = useAssetUrl(bookThumbnail(book))

  return (
    <motion.div
      className="photo-slide"
      animate={{
        scale: active ? 1 : 0.9,
        opacity: active ? 1 : 0.55,
      }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
    >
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
        className="photo-slide-cover group relative block w-full overflow-hidden rounded-2xl border border-black/10 bg-surface-raised shadow-[0_18px_50px_-20px_rgba(0,0,0,0.45)]"
      >
        {url ? (
          <img
            src={url}
            alt={bookName(book)}
            draggable={false}
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <span className="font-display text-3xl text-ink-muted">{bookName(book).slice(0, 2)}</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/55 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 p-4 text-left text-sm text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          {bookName(book)}
        </span>
      </button>
    </motion.div>
  )
}

/**
 * 横向图片浏览轨道：像浏览收藏品一样左右翻阅。
 * 支持鼠标拖动、触屏/平板手势、滚轮、左右按钮与方向键；松手后惯性吸附。
 */
export function PhotoCarousel({ books, onOpen, trackKey = 'all' }: PhotoCarouselProps) {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: 'center',
    containScroll: false,
    loop: books.length > 2,
    skipSnaps: false,
    duration: 26,
  })
  const [selected, setSelected] = useState(0)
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

  useEffect(() => {
    emblaApi?.scrollTo(0, true)
  }, [trackKey, emblaApi])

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
          {books.map((book, index) => (
            <div className="photo-carousel-slide" key={book.id}>
              <PhotoSlide book={book} active={index === selected} onOpen={onOpen} />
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

      <div className="mt-6 flex items-center justify-center gap-3">
        <span className="note-label tabular-nums">
          {String(selected + 1).padStart(2, '0')} / {String(books.length).padStart(2, '0')}
        </span>
        <div className="flex gap-1.5">
          {books.slice(0, Math.min(books.length, 12)).map((book, index) => (
            <button
              key={book.id}
              type="button"
              aria-label={`跳转到第 ${index + 1} 张`}
              onClick={() => emblaApi?.scrollTo(index)}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                index === selected ? 'w-6 bg-accent' : 'w-1.5 bg-line hover:bg-ink-muted'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
