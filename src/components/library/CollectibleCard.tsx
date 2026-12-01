import { useRef, useState } from 'react'
import {
  bookName,
  bookSpineColor,
  bookThickness,
  bookThumbnail,
  bookTilt,
} from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { useAssetUrl } from '../../hooks/useAssetUrl'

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

/**
 * 藏品卡：封面是绝对主角，左侧露出书脊细节。
 * 悬停时封面像实体藏品一样朝指针方向 3D 倾斜，带光泽扫过与纸张厚度边缘；
 * 每张卡依据自身厚度/倾斜参数产生细微差异，避免机械排布。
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
  const thickness = bookThickness(book)
  const spineColor = bookSpineColor(book)
  const spineText = book.spineText?.trim() || bookName(book)

  // 呼吸感：由 id 派生的稳定位移，让书列有高低错落（不随机跳动）
  const float = (index % 3) * 8
  // 宽度随厚度轻微变化：厚书略宽
  const widthShift = Math.round((thickness - 0.16) * 60)
  const coverWidth = 100 + Math.max(-6, Math.min(8, widthShift))
  const rotationDeg = bookTilt(book) * 26

  // 指针跟随：光标位置换算成 ±8° 以内的 3D 倾角，离开时回弹归位
  const handlePointerMove = (event: React.PointerEvent): void => {
    const scene = sceneRef.current
    if (!scene) return
    const rect = scene.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const px = (event.clientX - rect.left) / rect.width - 0.5
    const py = (event.clientY - rect.top) / rect.height - 0.5
    setTilt({ x: -py * 8, y: px * 10, lift: -6 })
  }

  const resetTilt = (): void => setTilt(REST_TILT)

  const coverTransform = `translateY(${tilt.lift}px) rotateX(${tilt.x.toFixed(2)}deg) rotateY(${tilt.y.toFixed(2)}deg)`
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
          borderRadius: dropTarget ? '12px' : undefined,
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
            <div
              ref={coverRef}
              className="collectible-cover relative mx-auto flex aspect-[3/4] overflow-hidden rounded-md border border-black/10 bg-surface-raised shadow-[0_12px_32px_-14px_rgba(0,0,0,0.4)] transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:shadow-[0_30px_60px_-22px_rgba(0,0,0,0.55)]"
              style={{ width: `${coverWidth}%`, transform: coverTransform }}
            >
              {/* 书脊：左侧稳定外露的窄条，带竖排文字与立体阴影 */}
              <div
                className="relative w-[12%] shrink-0 overflow-hidden"
                style={{
                  backgroundColor: spineColor,
                  boxShadow:
                    'inset -5px 0 10px rgba(0,0,0,0.28), inset 2px 0 3px rgba(255,255,255,0.12)',
                }}
                aria-hidden="true"
              >
                <span
                  className="absolute inset-0 flex items-center justify-center text-[8px] font-medium tracking-widest text-white/80"
                  style={{ writingMode: 'vertical-rl' }}
                >
                  {spineText.slice(0, 7)}
                </span>
              </div>

              {/* 封面主图 */}
              <div className="relative h-full flex-1 overflow-hidden">
                {url ? (
                  <img
                    src={url}
                    alt={bookName(book)}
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
                {/* 右侧纸张厚度边缘：倾斜时读作实体书的页口 */}
                <div
                  className="pointer-events-none absolute inset-y-[2px] right-0 w-[5px]"
                  aria-hidden="true"
                  style={{
                    background:
                      'linear-gradient(to left, rgba(0,0,0,0.16) 0%, rgba(255,255,255,0.6) 36%, rgba(92,86,72,0.2) 100%)',
                  }}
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
