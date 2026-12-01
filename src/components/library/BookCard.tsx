import type { Book, Category } from '../../domain/types'
import { CoverImage } from './CoverImage'

export type LibraryLayout = 'grid' | 'list' | 'compact'

interface BookCardProps {
  book: Book
  category?: Category
  layout: LibraryLayout
  onOpen: (book: Book) => void
}

const statusLabel: Record<Book['status'], string> = {
  unread: '未读',
  reading: '在读',
  finished: '已读',
  paused: '暂停',
}

export function BookCard({ book, category, layout, onOpen }: BookCardProps) {
  if (layout === 'list') {
    return (
      <button
        type="button"
        onClick={() => onOpen(book)}
        className="surface-card flex w-full items-center gap-4 p-4 text-left transition-colors hover:border-accent"
      >
        <CoverImage assetId={book.coverAssetId} title={book.title} className="h-20 w-14 shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-lg">{book.title}</span>
          <span className="mt-1 block truncate text-sm text-ink-muted">
            {book.author ?? '未知作者'}
            {category ? ` · ${category.name}` : ''}
          </span>
          <span className="mt-3 block h-1 w-full rounded-full bg-surface-raised">
            <span
              className="block h-1 rounded-full bg-accent"
              style={{ width: `${book.progress}%` }}
            />
          </span>
        </span>
        <span className="shrink-0 text-xs text-ink-muted">{statusLabel[book.status]}</span>
        <span className="shrink-0 text-xs text-ink-muted">{book.progress}%</span>
      </button>
    )
  }

  if (layout === 'compact') {
    return (
      <button
        type="button"
        onClick={() => onOpen(book)}
        className="surface-card flex items-center gap-3 p-3 text-left transition-colors hover:border-accent"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-xs text-ink">
          {book.title.slice(0, 1) || '书'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm">{book.title}</span>
          <span className="block truncate text-xs text-ink-muted">{book.author ?? '未知作者'}</span>
        </span>
        <span className="shrink-0 text-xs text-ink-muted">{book.progress}%</span>
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={() => onOpen(book)}
      className="surface-card flex flex-col p-4 text-left transition-colors hover:border-accent"
    >
      <CoverImage assetId={book.coverAssetId} title={book.title} className="aspect-[3/4] w-full" />
      <span className="mt-4 block truncate font-display text-lg">{book.title}</span>
      <span className="mt-1 block truncate text-sm text-ink-muted">{book.author ?? '未知作者'}</span>
      <span className="mt-3 block h-1 w-full rounded-full bg-surface-raised">
        <span
          className="block h-1 rounded-full bg-accent"
          style={{ width: `${book.progress}%` }}
        />
      </span>
      <span className="mt-3 flex items-center justify-between text-xs text-ink-muted">
        <span>{statusLabel[book.status]}</span>
        <span>{book.progress}%</span>
      </span>
    </button>
  )
}
