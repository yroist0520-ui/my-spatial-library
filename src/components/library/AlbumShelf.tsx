import { useCallback, useEffect, useRef, useState } from 'react'
import {
  bookAspect,
  bookName,
  bookOriginal,
  bookSpineColor,
  bookThickness,
  bookThumbnail,
  bookTilt,
} from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { preloadAsset, useAssetUrl } from '../../hooks/useAssetUrl'
import { useLibraryStore } from '../../store/libraryStore'

interface AlbumShelfProps {
  books: Book[]
  onOpen: (book: Book, coverElement: HTMLElement) => void
  /** 手动排序：把某本专辑移动到目标位置 */
  onMoveTo: (bookId: string, targetIndex: number) => void
}

interface SleeveProps {
  book: Book
  index: number
  onOpen: (book: Book, coverElement: HTMLElement) => void
  onPointerDownAlbum: (
    event: React.PointerEvent<HTMLButtonElement>,
    book: Book,
    index: number,
  ) => void
  dragging: boolean
}

/** 缺省宽高比：元数据缺失时的占位比例，图片加载后立即按真实比例回填 */
const FALLBACK_ASPECT = 0.75

/** 由书籍厚度参数换算 3D 书脊深度（px），与首页轮播保持一致 */
function spineDepth(thickness: number): number {
  const t = Math.max(0.12, Math.min(0.26, thickness))
  return Math.round(12 + (t - 0.12) * 150)
}

/**
 * 单本专辑：正面封面 + 左侧书脊 + 3D 侧面厚度。
 * 高度统一、宽度按图片原始宽高比动态计算——壁纸保竖版、横图保横版、方图保方图，
 * 绝不裁切拉伸。封面与书脊共处一个平面容器，天然无缝无白缝。
 */
function AlbumSleeve({
  book,
  index,
  onOpen,
  onPointerDownAlbum,
  dragging,
}: SleeveProps) {
  const coverRef = useRef<HTMLButtonElement>(null)
  const thumbUrl = useAssetUrl(bookThumbnail(book))
  const originalUrl = useAssetUrl(bookOriginal(book))
  const [originalReady, setOriginalReady] = useState(false)
  const [aspect, setAspect] = useState<number | null>(() => bookAspect(book))

  const depth = spineDepth(bookThickness(book))
  const spineColor = bookSpineColor(book)
  const spineText = book.spineText?.trim() || bookName(book)
  const spineLabel = spineText.slice(0, 8)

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

  const sleeveVars = {
    '--book-aspect': String(aspect ?? FALLBACK_ASPECT),
    '--book-depth': `${depth}px`,
    '--book-spine-color': spineColor,
    // 用户自定义的倾斜角度，作为静态微差叠加在陈列角度之上
    '--book-tilt': `${(bookTilt(book) * 18).toFixed(2)}deg`,
  } as React.CSSProperties

  return (
    <div
      className="album-slot"
      data-book-id={book.id}
      style={{
        animationDelay: `${Math.min(index, 10) * 45}ms`,
        opacity: dragging ? 0.9 : undefined,
      }}
    >
      <button
        type="button"
        ref={coverRef}
        className={`album-sleeve${dragging ? ' album-sleeve-dragging' : ''}`}
        style={sleeveVars}
        aria-label={`打开藏品 ${bookName(book)}`}
        onPointerDown={(event) => onPointerDownAlbum(event, book, index)}
        onClick={() => {
          if (coverRef.current) {
            onOpen(book, coverRef.current)
          }
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {/* 封面平面：书脊与封面同处一个 flex 容器，共享高度、零缝隙 */}
        <span className="album-face">
          <span className="album-spine" aria-hidden="true">
            <span>{spineLabel}</span>
          </span>
          <span className="album-cover">
            {thumbUrl ? (
              <img
                src={thumbUrl}
                alt={bookName(book)}
                draggable={false}
                onLoad={(event) => handleNaturalSize(event.currentTarget)}
                className="album-image"
              />
            ) : null}
            {originalUrl ? (
              <img
                src={originalUrl}
                alt=""
                aria-hidden="true"
                draggable={false}
                onLoad={(event) => {
                  handleNaturalSize(event.currentTarget)
                  setOriginalReady(true)
                }}
                className={`album-image album-image-original${
                  originalReady ? ' is-ready' : ''
                }`}
              />
            ) : null}
            {!originalUrl && !thumbUrl ? (
              <span className="album-placeholder">
                <span className="font-display text-xl">{bookName(book).slice(0, 2)}</span>
              </span>
            ) : null}
          </span>
        </span>

        {/* 3D 侧面：封面随陈列角度转动时自然露出厚度 */}
        <span className="book3d-spine book3d-spine-left" aria-hidden="true">
          <span>{spineLabel}</span>
        </span>
        <span className="book3d-spine book3d-spine-right" aria-hidden="true">
          <span>{spineLabel}</span>
        </span>
      </button>

      <p className="album-caption" title={bookName(book)}>
        {bookName(book)}
      </p>
    </div>
  )
}

/**
 * 专辑陈列墙：藏品沿水平方向连续排布，像一整排竖立的黑胶封套。
 * - 横向滚动 + scroll-snap 吸附，手指滑动、滚轮、拖动均可浏览
 * - 越靠近陈列中心的专辑越正面、越靠边转得越多，形成向中心收拢的空间层次
 * - 长按（或鼠标按住）可拖动专辑调整顺序，松手平滑吸附
 */
export function AlbumShelf({ books, onOpen, onMoveTo }: AlbumShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const draggingRef = useRef(false)
  const suppressClickRef = useRef(false)
  const dragState = useRef<{
    id: string
    index: number
    pointerId: number
    startX: number
    startY: number
    moved: boolean
    timer: number | null
  } | null>(null)

  /** 逐帧计算每本专辑相对陈列中心的偏移，写入 CSS 变量驱动立体姿态 */
  const updateOffsets = useCallback((): void => {
    const track = trackRef.current
    if (!track) return
    const rect = track.getBoundingClientRect()
    const center = rect.left + rect.width / 2
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || '0') || 0
    const slots = track.querySelectorAll<HTMLElement>('.album-slot')
    slots.forEach((slot) => {
      const slotRect = slot.getBoundingClientRect()
      const step = (slotRect.width || 1) + gap
      const offset = Math.max(-2.2, Math.min(2.2, (slotRect.left + slotRect.width / 2 - center) / step))
      const depth = Math.min(Math.abs(offset), 2)
      slot.style.setProperty('--shelf-offset', offset.toFixed(4))
      slot.style.setProperty('--shelf-scale', (1 - depth * 0.045).toFixed(4))
      slot.style.setProperty('--shelf-dim', (1 - depth * 0.16).toFixed(4))
    })
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    updateOffsets()
    const onScroll = (): void => updateOffsets()
    track.addEventListener('scroll', onScroll, { passive: true })
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => updateOffsets()) : null
    observer?.observe(track)
    return () => {
      track.removeEventListener('scroll', onScroll)
      observer?.disconnect()
    }
  }, [updateOffsets, books.length])

  /** 初始从第一张专辑开始：浏览器的居中吸附可能把轨道推到末尾 */
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    track.scrollLeft = 0
    const frame = requestAnimationFrame(() => {
      track.scrollLeft = 0
      updateOffsets()
    })
    return () => cancelAnimationFrame(frame)
  }, [updateOffsets, books.length])

  /** 预加载邻近专辑的原图，横向滑动时立刻可见 */
  useEffect(() => {
    books.slice(0, 8).forEach((book) => preloadAsset(bookOriginal(book)))
  }, [books])

  /** 找到指针位置对应的目标位置 */
  const findTargetIndex = useCallback((clientX: number): number => {
    const track = trackRef.current
    if (!track) return -1
    const slots = Array.from(track.querySelectorAll<HTMLElement>('.album-slot'))
    let best = -1
    let bestDistance = Number.POSITIVE_INFINITY
    slots.forEach((slot, index) => {
      const rect = slot.getBoundingClientRect()
      const distance = Math.abs(rect.left + rect.width / 2 - clientX)
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    })
    return best
  }, [])

  const handlePointerDownAlbum = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>, book: Book, index: number): void => {
      if (typeof event.button === 'number' && event.button !== 0) return
      const delay = event.pointerType === 'mouse' ? 200 : 320
      const state = {
        id: book.id,
        index,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        moved: false,
        timer: window.setTimeout(() => {
          const current = dragState.current
          if (!current || current.moved) return
          draggingRef.current = true
          suppressClickRef.current = true
          setDraggingId(current.id)
          const track = trackRef.current
          if (track) track.style.scrollSnapType = 'none'
        }, delay),
      }
      dragState.current = state
    },
    [],
  )

  useEffect(() => {
    const onMove = (event: PointerEvent): void => {
      const current = dragState.current
      if (!current) return
      const distance = Math.hypot(event.clientX - current.startX, event.clientY - current.startY)
      if (!draggingRef.current) {
        // 尚未进入拖动：明显位移判定为滚动手势，放弃长按
        if (distance > 8) {
          if (current.timer) window.clearTimeout(current.timer)
          current.moved = true
          dragState.current = null
        }
        return
      }
      event.preventDefault()
      const target = findTargetIndex(event.clientX)
      if (target >= 0 && target !== current.index) {
        current.index = target
        onMoveTo(current.id, target)
      }
    }

    const finish = (): void => {
      const current = dragState.current
      if (current?.timer) window.clearTimeout(current.timer)
      dragState.current = null
      if (!draggingRef.current) return
      draggingRef.current = false
      setDraggingId(null)
      const track = trackRef.current
      if (track) track.style.scrollSnapType = ''
      window.setTimeout(() => {
        suppressClickRef.current = false
      }, 80)
    }

    window.addEventListener('pointermove', onMove, { passive: false })
    window.addEventListener('pointerup', finish)
    window.addEventListener('pointercancel', finish)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', finish)
      window.removeEventListener('pointercancel', finish)
    }
  }, [findTargetIndex, onMoveTo])

  if (books.length === 0) return null

  return (
    <div className="album-shelf">
      <div className="album-shelf-track" ref={trackRef}>
        {books.map((book, index) => (
          <AlbumSleeve
            key={book.id}
            book={book}
            index={index}
            dragging={draggingId === book.id}
            onOpen={(target, element) => {
              if (suppressClickRef.current) {
                suppressClickRef.current = false
                return
              }
              onOpen(target, element)
            }}
            onPointerDownAlbum={handlePointerDownAlbum}
          />
        ))}
      </div>
    </div>
  )
}
