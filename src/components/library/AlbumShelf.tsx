import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  onOpen: (book: Book, coverElement: HTMLElement) => void
  onPointerDownAlbum: (
    event: React.PointerEvent<HTMLButtonElement>,
    book: Book,
    index: number,
  ) => void
  focused: boolean
  dragging: boolean
}

/** 缺省宽高比：元数据缺失时的占位比例，图片加载后立即按真实比例回填 */
const FALLBACK_ASPECT = 0.75

/** 由藏品厚度参数换算封套侧厚（px），与浏览页保持同一套装帧语言 */
function spineDepth(thickness: number): number {
  const t = Math.max(0.12, Math.min(0.26, thickness))
  return Math.round(13 + (t - 0.12) * 96)
}

/**
 * 按视口宽度给出一组陈列参数。
 * 只改变透视距离、转角上限与后退步长，不改变「连续排开的黑胶墙」这套设计语言。
 */
interface ShelfTuning {
  tilt: number
  depth: number
  perspective: number
  scaleStep: number
  /** 角度随屏幕位置变化的陡度：窄屏更陡，保证同屏少量专辑也有明显朝向差异 */
  gain: number
}

function tuningFor(width: number): ShelfTuning {
  if (width < 640) {
    return { tilt: 42, depth: 62, perspective: 760, scaleStep: 0.02, gain: 1.15 }
  }
  if (width < 1024) {
    return { tilt: 45, depth: 46, perspective: 1200, scaleStep: 0.018, gain: 1.45 }
  }
  return { tilt: 46, depth: 52, perspective: 1400, scaleStep: 0.018, gain: 1.05 }
}

/** 每张专辑固定的微小姿态差：让相邻封套的朝向不完全相同，像被人手一张张摆上去 */
function microAngle(seed: string): number {
  let hash = 0
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100003
  }
  return ((hash % 1000) / 1000 - 0.5) * 11
}

/**
 * 单张专辑：正面封面 + 书脊条 + 左右侧厚 + 顶部纸边，共用一个 3D 变换根。
 * 高度统一、宽度按图片原始宽高比动态计算——竖版保竖、横版保横，绝不裁切拉伸。
 */
function AlbumSleeve({ book, onOpen, onPointerDownAlbum, focused, dragging }: SleeveProps) {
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
    // 用户自定义的倾斜，作为静态偏置叠加在陈列角度之上
    '--book-tilt': `${(bookTilt(book) * 16).toFixed(2)}deg`,
  } as React.CSSProperties

  return (
    <div className="album-slot" data-book-id={book.id} style={sleeveVars}>
      <button
        type="button"
        ref={coverRef}
        data-photo-id={book.id}
        data-focused={focused ? 'true' : undefined}
        data-dragging={dragging ? 'true' : undefined}
        className="album-sleeve"
        aria-label={`打开藏品 ${bookName(book)}`}
        onPointerDown={(event) => onPointerDownAlbum(event, book, 0)}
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
            <span className="album-sheen" aria-hidden="true" />
            {!originalUrl && !thumbUrl ? (
              <span className="album-placeholder">
                <span className="font-display text-xl">{bookName(book).slice(0, 2)}</span>
              </span>
            ) : null}
          </span>
        </span>

        {/* 封套侧厚：与封面共用同一变换根，转动时自然露出纸盒的厚度 */}
        <span className="sleeve-edge sleeve-edge-left" aria-hidden="true" />
        <span className="sleeve-edge sleeve-edge-right" aria-hidden="true" />
        <span className="sleeve-edge sleeve-edge-top" aria-hidden="true" />
      </button>

      <p className="album-caption" title={bookName(book)}>
        {bookName(book)}
      </p>
    </div>
  )
}

interface SlotMetric {
  el: HTMLElement
  bookId: string
  center: number
  width: number
  micro: number
}

/**
 * 收藏馆专辑陈列墙：一整排竖立、朝向各异的黑胶封套。
 * - 每张专辑按「与陈列中心的距离」计算自己的转角：左侧向一侧转、右侧向另一侧转，
 *   中央也保留微小角度，形成连续的纵深队列，而不是一排平面卡片
 * - 越靠外越向纵深后退、略微缩小，封面与侧厚的关系始终成立
 * - 横向滚动（手指滑动 / 触控板 / 滚轮）+ 长按拖动排序
 */
export function AlbumShelf({ books, onOpen, onMoveTo }: AlbumShelfProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const draggingRef = useRef(false)
  const suppressClickRef = useRef(false)
  const metricsRef = useRef<SlotMetric[]>([])
  const tuningRef = useRef<ShelfTuning>(tuningFor(1024))
  const frameRef = useRef(0)
  const focusTimerRef = useRef(0)
  const dragState = useRef<{
    id: string
    index: number
    pointerId: number
    startX: number
    startY: number
    moved: boolean
    timer: number | null
  } | null>(null)

  /** 逐帧把「相对陈列中心的距离」换算成转角 / 纵深 / 缩放，写入每张专辑 */
  const applyPlacement = useCallback((): void => {
    const track = trackRef.current
    if (!track || metricsRef.current.length === 0) return
    const tuning = tuningRef.current
    const centerX = track.scrollLeft + track.clientWidth / 2
    // 以「半个视口」为归一化尺度：不同屏宽下同一屏幕位置得到相同的姿态，
    // 同屏专辑数量变化时空间语言也保持一致。
    const span = Math.max(1, track.clientWidth * (track.clientWidth < 640 ? 0.42 : 0.34))
    for (const metric of metricsRef.current) {
      const raw = (metric.center - centerX) / span
      const u = Math.max(-2.4, Math.min(2.4, raw))
      const abs = Math.abs(u)
      // tanh 让中心附近的变化细腻，远端平滑收束，不会突然拧到底
      const angle = Math.tanh(u * tuning.gain) * tuning.tilt + metric.micro
      const z = -Math.min(abs, 2.4) * tuning.depth
      const scale = 1 - Math.min(abs, 2.4) * tuning.scaleStep
      const dim = 1 - Math.min(abs, 2.2) * 0.075
      metric.el.style.setProperty('--shelf-angle', `${angle.toFixed(2)}deg`)
      metric.el.style.setProperty('--shelf-z', `${z.toFixed(2)}px`)
      metric.el.style.setProperty('--shelf-scale', scale.toFixed(4))
      metric.el.style.setProperty('--shelf-dim', dim.toFixed(3))
      metric.el.style.setProperty('--shelf-caption', Math.max(0, 1 - abs * 0.46).toFixed(3))
      // 侧光：转角越大，封套表面的掠射高光越强，强化「这是一块立起来的板」的读感
      metric.el.style.setProperty('--shelf-sheen', (0.08 + Math.min(abs, 2.2) * 0.13).toFixed(3))
      metric.el.style.zIndex = String(240 - Math.round(abs * 22))
    }
  }, [])

  const schedulePlacement = useCallback((): void => {
    if (frameRef.current) return
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      applyPlacement()
    })
  }, [applyPlacement])

  /** 缓存每张专辑在轨道内容中的中心位置：滚动时只读 scrollLeft，不再逐张测量 */
  const measure = useCallback((): void => {
    const track = trackRef.current
    if (!track) return
    tuningRef.current = tuningFor(window.innerWidth)
    track.style.setProperty('--shelf-perspective', `${tuningRef.current.perspective}px`)
    const slots = Array.from(track.querySelectorAll<HTMLElement>('.album-slot'))
    metricsRef.current = slots.map((el) => ({
      el,
      bookId: el.dataset.bookId ?? '',
      center: el.offsetLeft + el.offsetWidth / 2,
      width: Math.max(1, el.offsetWidth),
      micro: microAngle(el.dataset.bookId ?? ''),
    }))
    applyPlacement()
  }, [applyPlacement])

  useLayoutEffect(() => {
    measure()
    const track = trackRef.current
    if (!track) return
    const observer =
      typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null
    observer?.observe(track)
    const onResize = (): void => measure()
    window.addEventListener('resize', onResize)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', onResize)
    }
  }, [measure, books])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const onScroll = (): void => schedulePlacement()
    track.addEventListener('scroll', onScroll, { passive: true })
    return () => track.removeEventListener('scroll', onScroll)
  }, [schedulePlacement])

  /** 初始从第一张专辑开始：浏览器的居中吸附可能把轨道推到末尾 */
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    track.scrollLeft = 0
    const frame = requestAnimationFrame(() => {
      track.scrollLeft = 0
      measure()
    })
    return () => cancelAnimationFrame(frame)
  }, [measure, books])

  /** 预加载邻近专辑的原图，横向滑动时立刻可见 */
  useEffect(() => {
    books.slice(0, 8).forEach((book) => preloadAsset(bookOriginal(book)))
  }, [books])

  useEffect(() => () => window.clearTimeout(focusTimerRef.current), [])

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

  /** 点击：先在原位转向正面并抬起，再交给详情层做 FLIP 放大 */
  const handleOpen = useCallback(
    (book: Book, element: HTMLElement): void => {
      if (suppressClickRef.current) {
        suppressClickRef.current = false
        return
      }
      setFocusedId(book.id)
      window.clearTimeout(focusTimerRef.current)
      focusTimerRef.current = window.setTimeout(() => setFocusedId(null), 900)
      onOpen(book, element)
    },
    [onOpen],
  )

  if (books.length === 0) return null

  return (
    <div className="album-shelf">
      <div className="album-shelf-stage">
        <div className="album-shelf-track" ref={trackRef}>
          {books.map((book, index) => (
            <AlbumSleeve
              key={book.id}
              book={book}
              focused={focusedId === book.id}
              dragging={draggingId === book.id}
              onOpen={handleOpen}
              onPointerDownAlbum={(event, target) => handlePointerDownAlbum(event, target, index)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
