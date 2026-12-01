import {
  ArrowUpRight,
  Boxes,
  House,
  Library,
  PenTool,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/EmptyState'
import { bookName, bookThumbnail } from '../domain/photoMigration'
import { useAssetUrl } from '../hooks/useAssetUrl'
import { useLibraryStore } from '../store/libraryStore'

interface Entry {
  to: string
  label: string
  caption: string
  description: string
  icon: LucideIcon
}

const entries: Entry[] = [
  { to: '/library', label: '照片书架', caption: '2D LIBRARY', description: '上传、分类与快速管理照片', icon: Library },
  { to: '/room', label: '3D 书架', caption: '3D SHELF', description: '走进空间，查看立体书籍', icon: Boxes },
  { to: '/studio', label: '简化 DIY', caption: 'STUDIO', description: '书架、贴纸与书籍参数', icon: PenTool },
  { to: '/', label: '回到首页', caption: 'HOME', description: '查看概览与最近上传', icon: House },
]

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="surface-card p-5">
      <p className="note-label">{label}</p>
      <p className="mt-3 font-display text-3xl tracking-tight">
        {value}
        <span className="ml-2 text-sm text-ink-muted">{hint}</span>
      </p>
    </div>
  )
}

function Thumbnail({ assetId, title }: { assetId: string | null; title: string }) {
  const url = useAssetUrl(assetId)
  if (!url) {
    return null
  }
  return <img src={url} alt={title} className="h-full w-full object-cover" />
}

export function HomePage() {
  const books = useLibraryStore((state) => state.books)
  const categories = useLibraryStore((state) => state.categories)
  const shelves = useLibraryStore((state) => state.shelves)

  const recent = [...books]
    .sort((a, b) =>
      (b.uploadedAt ?? b.createdAt).localeCompare(a.uploadedAt ?? a.createdAt),
    )
    .slice(0, 4)
  const edited = [...books]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4)

  return (
    <div className="space-y-10">
      <section>
        <p className="note-label">OVERVIEW</p>
        <h2 className="mt-2 font-display text-3xl tracking-tight sm:text-4xl">
          让每一张照片，成为一本书。
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-muted">
          上传照片，它们会自动变成有厚度的立体书，安静地立在书架上。点击才展开完整图片与故事。
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="照片" value={books.length} hint="张" />
        <Stat label="分类" value={categories.length} hint="组" />
        <Stat label="书架" value={shelves.length} hint="座" />
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="font-display text-xl tracking-tight">进入书房</h2>
          <span className="note-label">SHORTCUTS</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {entries.map((entry) => (
            <Link
              key={entry.to + entry.label}
              to={entry.to}
              className="surface-card group flex items-start gap-4 p-6 transition-colors hover:border-accent"
            >
              <span className="mt-1 text-accent">
                <entry.icon size={20} strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3">
                  <span className="font-display text-lg">{entry.label}</span>
                  <ArrowUpRight
                    size={16}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className="text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </span>
                <span className="note-label mt-2 block">{entry.caption}</span>
                <span className="mt-2 block text-sm leading-6 text-ink-muted">
                  {entry.description}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 font-display text-xl tracking-tight">最近上传</h2>
          {recent.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {recent.map((book) => (
                <div key={book.id} className="surface-card overflow-hidden">
                  <div className="aspect-[4/3] overflow-hidden bg-surface-raised">
                    {bookThumbnail(book) ? (
                      <Thumbnail assetId={bookThumbnail(book)} title={bookName(book)} />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[11px] text-ink-muted">
                        无预览
                      </div>
                    )}
                  </div>
                  <p className="truncate px-3 py-2 text-xs">{bookName(book)}</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="还没有上传照片"
              description="上传的第一张照片会立刻出现在这里，并成为一本书。"
              meta="NO RECENT PHOTOS"
            />
          )}
        </div>

        <div>
          <h2 className="mb-4 font-display text-xl tracking-tight">最近编辑</h2>
          {edited.length > 0 ? (
            <div className="grid gap-3">
              {edited.map((book) => (
                <div key={book.id} className="surface-card flex items-center justify-between p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{bookName(book)}</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      {book.description || '暂无描述'}
                    </p>
                  </div>
                  <p className="ml-4 shrink-0 note-label">EDITED</p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="还没有编辑记录"
              description="修改照片名称、描述或书脊参数后，会显示在这里。"
              meta="NO RECENT EDITS"
            />
          )}
        </div>
      </section>
    </div>
  )
}
