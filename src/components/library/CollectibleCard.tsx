import { useRef, useState } from 'react'
import {
  bookAspect,
  bookName,
  bookSpineColor,
  bookThickness,
  bookThumbnail,
  bookTilt,
} from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { useAssetUrl } from '../../hooks/useAssetUrl'
import { useLibraryStore } from '../../store/libraryStore'

interface CollectibleCardProps {
  book: Book
  index: number
  onOpen: (book: Book, coverElement: HTMLElement) => void
  dragging?: boolean
  dropTarget?: boolean
  onDragStart?: (id: string) => void
  onDragEnd?: () => void
  onDragOver?: (id: string) => void
  onDrop?: (id: string) => void
}

interface CoverTilt {
  x: number
  y: number
  lift: number
}

const REST_TILT: CoverTilt = { x: 0, y: 0, lift: 0 }

/** 由书籍厚度参数换算 3D 书脊深度（px），与首页轮播保持一致 */
function spineDepth(thickness: number): number {
  const t = Math.max(0.12, Math.min(0.26, thickness))
  return Math.round(14 + (t - 0.12) * 170)
}

/** 缺省宽高比：元数据缺失时的占位比例，图片加载后立即按真实比例回填 */
const FALLBACK_ASPECT = 0.75

/**
 * 藏品卡：封面是绝对主角，左侧露出书脊细节。
 * 书体是真正的 CSS 3D 结构（封面 + 两侧书脊面）；书籍高度统一、
 * 宽度按图片原始宽高比动态计算，壁纸保持竖版、横图保持横版，绝不裁切拉伸。
 */
export function CollectibleCard({
  book,
  index,
  onOpen,
  dragging,
  dropTarget,
  onDragStart,
  onDragEnd,
  onDragOver,
  onDrop,
}: CollectibleCardProps) {
  const coverRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<HTMLDivElement>(null)
  const url = useAssetUrl(bookThumbnail(book))
  const [tilt, setTilt] = useState<CoverTilt>(REST_TILT)
  const [aspect, setAspect] = useState<number | null>(() => bookAspect(book))
  const thickness = bookThickness(book)
  const spineColor = bookSpineColor(book)
  const spineText = book.spineText?.trim() || bookName(book)
  const depth = spineDepth(thickness)

  // 呼吸感：由 id 派生的稳定位移，让书列有高低错落（不随机跳动）
  const float = (index % 3) * 8
  const rotationDeg = bookTilt(book) * 26

  // 指针跟随：光标位置换算成 ±12° 以内的 3D 倾角，离开时回弹归位
  const handlePointerMove = (event: React.PointerEvent): void => {
    const scene = sceneRef.current
    if (!scene) return
    const rect = scene.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: -py * 9, y: px * 12, lift: -6 })
  }

  const resetTilt = (): void => setTilt(REST_TILT)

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

  const bookTransform = `translateY(${tilt.lift}px) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`
  const sheenAngle = 105 + tilt.y * 4

  return (
    <div
      className="collectible-card"
      style={{
        animationDelay: `${Math.min(index, 12) * 45}ms`,
        opacity: dragging ? 0.4 : 1,
      }}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', book.id)
        onDragStart?.(book.id)
      }}
      onDragEnd={() => onDragEnd?.()}
      onDragOver={(event) => {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        onDragOver?.(book.id)
      }}
      onDrop={(event) => {
        event.preventDefault()
        onDrop?.(book.id)
      }}
    >
      <div
        style={{
          transform: `translateY(${float}px) rotate(${rotationDeg * 0.1}deg)`,
          outline: dropTarget ? '2px dashed rgb(var(--color-accent))' : undefined,
          outlineOffset: '8px',
          transition: 'outline-color 180ms ease',
        }}
      >
        <div
          ref={sceneRef}
          className="collectible-scene"
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
        >
          <button
            type="button"
            onClick={() => {
              if (coverRef.current) {
                onOpen(book, coverRef.current)
              }
            }}
            aria-label={`打开藏品 ${bookName(book)}`}
            className="group block w-full text-left"
          >
            {/* 3D 书体：高度统一，宽度按原始宽高比 + 书脊深度计算 */}
            <div
              ref={coverRef}
              className="collectible-book"
              style={{
                '--book-aspect': String(aspect ?? FALLBACK_ASPECT),
                '--book-depth': `${depth}px`,
                '--book-spine-color': spineColor,
                height: 'var(--card-h)',
                width: 'min(100%, calc(var(--card-h) * var(--book-aspect) + var(--book-depth)))',
                transform: bookTransform,
              } as React.CSSProperties}
            >
              <div className="collectible-cover relative flex h-full w-full overflow-hidden bg-surface-raised shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08),0_12px_32px_-14px_rgba(0,0,0,0.4)] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08),0_30px_60px_-22px_rgba(0,0,0,0.55)]">
                {/* 书脊：紧贴封面左缘的窄条，与封面共享高度，无缝衔接 */}
                <div
                  className="relative shrink-0 overflow-hidden"
                  style={{
                    width: 'var(--book-depth)',
                    backgroundColor: spineColor,
                    boxShadow:
                      'inset -5px 0 10px rgba(0,0,0,0.28), inset 2px 0 3px rgba(255,255,255,0.12)',
                  }}
                  aria-hidden="true"
                >
                  <span
                    className="absolute inset-0 flex items-center justify-center text-[9px] font-medium tracking-widest text-white/80"
                    style={{ writingMode: 'vertical-rl' }}
                  >
                    {spineText.slice(0, 7)}
                  </span>
                </div>

                {/* 封面主图：区域比例与原图一致，object-cover 不产生额外裁切 */}
                <div className="relative h-full min-w-0 flex-1 overflow-hidden">
                  {url ? (
                    <img
                      src={url}
                      alt={bookName(book)}
                      onLoad={(event) => handleNaturalSize(event.currentTarget)}
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      draggable={false}
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-3 text-center">
                      <span className="font-display text-2xl leading-snug">{bookName(book).slice(0, 2)}</span>
                      <span className="note-label">NO COVER</span>
                    </div>
                  )}
                  {/* 书脊与封面交界的自然凹痕 */}
                  <div
                    className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r from-black/25 to-transparent"
                    aria-hidden="true"
                  />
                  {/* 悬停光泽：随指针角度轻扫，呼应 3D 倾斜 */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    aria-hidden="true"
                    style={{
                      background: `linear-gradient(${sheenAngle}deg, rgba(255,255,255,0) 40%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0) 60%)`,
                    }}
                  />
                </div>
              </div>

              {/* 书脊侧面：静止时与封面垂直（不可见），悬停倾斜时露出厚度 */}
              <div className="book3d-spine book3d-spine-left" aria-hidden="true">
                <span>{spineText.slice(0, 7)}</span>
              </div>
              <div className="book3d-spine book3d-spine-right" aria-hidden="true">
                <span>{spineText.slice(0, 7)}</span>
              </div>
            </div>

            {/* 藏品名：默认弱化，hover 时提亮，减少信息噪音 */}
            <p className="collectible-title mt-4 truncate text-center text-[13px] text-ink-muted transition-colors duration-300 group-hover:text-ink">
              {bookName(book)}
            </p>
          </button>
        </div>
      </div>
    </div>
  )
}
