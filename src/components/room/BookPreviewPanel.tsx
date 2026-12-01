import { X } from 'lucide-react'
import { bookDescription, bookName, bookOriginal } from '../../domain/photoMigration'
import type { Book, Category } from '../../domain/types'
import { useAssetUrl } from '../../hooks/useAssetUrl'
import { primaryButtonClass } from '../uiClasses'

interface BookPreviewPanelProps {
  book: Book
  categories: Category[]
  onClose: () => void
}

function formatDate(value: string | undefined): string {
  if (!value) {
    return '未知'
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * 书籍预览面板：展示原始高清图片与详细信息。
 * 只在书籍动画到正面后伴随显示，关闭时不打断恢复动画。
 */
export function BookPreviewPanel({ book, categories, onClose }: BookPreviewPanelProps) {
  const originalUrl = useAssetUrl(bookOriginal(book))
  const category = categories.find((item) => item.id === book.categoryId)

  return (
    <aside
      data-testid="book-preview-panel"
      className="pointer-events-auto absolute bottom-4 right-4 top-4 z-20 flex w-[340px] max-w-[86vw] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_18px_48px_rgba(31,27,20,0.14)]"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <div className="min-w-0">
          <p className="note-label">PREVIEW</p>
          <h3 className="mt-1 truncate font-display text-lg">{bookName(book)}</h3>
        </div>
        <button
          type="button"
          aria-label="关闭预览"
          onClick={onClose}
          className="rounded-full border border-line p-2 text-ink-muted transition-colors hover:border-accent hover:text-ink"
        >
          <X size={16} strokeWidth={1.6} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {originalUrl ? (
          <img
            src={originalUrl}
            alt={bookName(book)}
            className="w-full rounded-xl border border-line object-contain"
          />
        ) : (
          <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-line text-xs text-ink-muted">
            没有可显示的原始图片
          </div>
        )}

        <dl className="mt-4 space-y-3 text-sm">
          <div>
            <dt className="note-label">描述</dt>
            <dd className="mt-1 leading-6 text-ink">{bookDescription(book) || '暂无描述'}</dd>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <dt className="note-label">分类</dt>
              <dd className="mt-1 flex items-center gap-2">
                {category ? (
                  <>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: category.color }}
                      aria-hidden="true"
                    />
                    {category.name}
                  </>
                ) : (
                  '未分类'
                )}
              </dd>
            </div>
            <div>
              <dt className="note-label">上传时间</dt>
              <dd className="mt-1">{formatDate(book.uploadedAt ?? book.createdAt)}</dd>
            </div>
          </div>
          <div>
            <dt className="note-label">备注</dt>
            <dd className="mt-1 leading-6 text-ink">{book.note || '暂无备注'}</dd>
          </div>
          {book.tags.length > 0 ? (
            <div>
              <dt className="note-label">标签</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {book.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-muted"
                  >
                    {tag}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
        </dl>
      </div>

      <div className="border-t border-line px-5 py-4">
        <button type="button" className={`${primaryButtonClass} w-full`} onClick={onClose}>
          关闭预览
        </button>
      </div>
    </aside>
  )
}
