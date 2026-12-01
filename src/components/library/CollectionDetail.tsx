import { ArrowLeft, Pencil, X } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  bookDescription,
  bookName,
  bookOriginal,
  bookSpineColor,
  bookThumbnail,
} from '../../domain/photoMigration'
import type { Book, Category } from '../../domain/types'
import { useAssetUrl } from '../../hooks/useAssetUrl'

interface CollectionDetailProps {
  book: Book | null
  category?: Category
  /** 点击的封面元素，用于 FLIP 共享元素过渡；为空时退回中心淡入 */
  origin: HTMLElement | null
  onClose: () => void
  onEdit: (book: Book) => void
}

type Phase = 'entering' | 'open' | 'leaving'

/**
 * 沉浸式藏品详情：
 * 点击书封后，封面从书架原位置连续移动到视觉中心并展开；
 * 高清原图渐显、背景弱化、文字按时序淡入；关闭时完整还原。
 */
export function CollectionDetail({ book, category, origin, onClose, onEdit }: CollectionDetailProps) {
  const [phase, setPhase] = useState<Phase>('entering')
  const stageRef = useRef<HTMLDivElement>(null)
  const coverRef = useRef<HTMLDivElement>(null)
  const thumbUrl = useAssetUrl(book ? bookThumbnail(book) : null)
  const originalUrl = useAssetUrl(book ? bookOriginal(book) : null)
  const [originalReady, setOriginalReady] = useState(false)

  const mounted = Boolean(book)

  // 记录打开的封面矩形，供关闭时还原
  const originRectRef = useRef<DOMRect | null>(null)

  useLayoutEffect(() => {
    if (!mounted) {
      return
    }
    originRectRef.current = origin?.getBoundingClientRect() ?? null
    setOriginalReady(false)
    setPhase('entering')
    // 双帧后触发过渡，确保初始 transform 已生效
    const first = requestAnimationFrame(() => {
      requestAnimationFrame(() => setPhase('open'))
    })
    return () => cancelAnimationFrame(first)
  }, [mounted, book?.id, origin])

  // 高清原图加载完成后渐显
  useEffect(() => {
    if (!originalUrl) {
      return
    }
    const image = new Image()
    image.onload = () => setOriginalReady(true)
    image.src = originalUrl
  }, [originalUrl])

  const requestClose = useCallback(() => {
    setPhase('leaving')
    window.setTimeout(onClose, 420)
  }, [onClose])

  // ESC 关闭
  useEffect(() => {
    if (!mounted) {
      return
    }
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [mounted, requestClose])

  if (!book) {
    return null
  }

  // FLIP：计算封面从原位置到中心的位移与缩放
  let flipStyle: React.CSSProperties = {}
  if (phase === 'entering' && originRectRef.current && coverRef.current) {
    const target = coverRef.current.getBoundingClientRect()
    const source = originRectRef.current
    if (target.width > 0 && target.height > 0) {
      const dx = source.left + source.width / 2 - (target.left + target.width / 2)
      const dy = source.top + source.height / 2 - (target.top + target.height / 2)
      const scale = Math.min(source.width / target.width, source.height / target.height)
      flipStyle = {
        transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
        opacity: 0.7,
      }
    }
  } else if (phase === 'leaving' && originRectRef.current && coverRef.current) {
    const target = coverRef.current.getBoundingClientRect()
    const source = originRectRef.current
    if (target.width > 0 && target.height > 0) {
      const dx = source.left + source.width / 2 - (target.left + target.width / 2)
      const dy = source.top + source.height / 2 - (target.top + target.height / 2)
      const scale = Math.min(source.width / target.width, source.height / target.height)
      flipStyle = {
        transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
        opacity: 0.4,
      }
    }
  }

  const backdropVisible = phase === 'open'
  const spineColor = bookSpineColor(book)

  // 渲染到 body，避免任何祖先的 transform/backdrop-filter 影响 fixed 定位
  return createPortal(
    <div
      ref={stageRef}
      className="detail-stage fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={`藏品详情 ${bookName(book)}`}
    >
      {/* 背景弱化：非线性渐入的毛玻璃遮罩 */}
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

      <div className="relative z-10 grid w-full max-w-5xl grid-cols-1 items-center gap-8 px-5 py-16 sm:px-8 md:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] md:gap-14">
        {/* 藏品封面：FLIP 主体 */}
        <div className="flex justify-center">
          <div
            ref={coverRef}
            className="detail-cover relative w-full max-w-[420px] origin-center"
            style={{
              ...flipStyle,
              transition:
                phase === 'open'
                  ? 'transform 620ms cubic-bezier(0.22,1,0.36,1), opacity 420ms ease'
                  : 'none',
            }}
          >
            <div
              className="relative aspect-[3/4] overflow-hidden rounded-lg border border-white/10 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.7)]"
              style={{ backgroundColor: spineColor }}
            >
              {thumbUrl ? (
                <img
                  src={thumbUrl}
                  alt={bookName(book)}
                  className="absolute inset-0 h-full w-full object-cover"
                  draggable={false}
                />
              ) : null}
              {/* 高清原图渐显 */}
              {originalUrl ? (
                <img
                  src={originalUrl}
                  alt=""
                  aria-hidden="true"
                  onLoad={() => setOriginalReady(true)}
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out ${
                    originalReady ? 'opacity-100' : 'opacity-0'
                  }`}
                  draggable={false}
                />
              ) : null}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/25 to-transparent"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>

        {/* 详情信息：按时间顺序淡入 */}
        <div className="text-white">
          {category ? (
            <p className={`detail-text detail-text-1 note-label !text-white/60`}>
              {category.name}
            </p>
          ) : (
            <p className="detail-text detail-text-1 note-label !text-white/60">COLLECTION</p>
          )}
          <h2 className="detail-text detail-text-2 mt-4 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
            {bookName(book)}
          </h2>
          <p className="detail-text detail-text-3 mt-6 max-w-md text-sm leading-7 text-white/75">
            {bookDescription(book) || '一张被珍藏的影像，安静地立在你的书架上。'}
          </p>

          <div className="detail-text detail-text-4 mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/55">
            <span>上传于 {new Date(book.uploadedAt ?? book.createdAt).toLocaleDateString('zh-CN')}</span>
            {book.tags.length > 0 ? <span>{book.tags.join(' · ')}</span> : null}
          </div>

          <div className="detail-text detail-text-5 mt-10 flex flex-wrap items-center gap-3">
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
              返回书架
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
