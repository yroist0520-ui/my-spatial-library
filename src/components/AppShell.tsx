import { Image, LayoutGrid, type LucideIcon } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { CloudSyncBadge } from './CloudSyncBadge'
import { ThemeSwitcher } from './ThemeSwitcher'
import { useTheme } from '../hooks/useTheme'

const CloudSyncPanel = lazy(() =>
  import('./CloudSyncPanel').then((module) => ({ default: module.CloudSyncPanel })),
)
import { useLibraryStore } from '../store/libraryStore'
import { useHydrated } from '../store/useHydrated'

interface NavItem {
  to: string
  label: string
  caption: string
  icon: LucideIcon
  end?: boolean
}

const navItems: NavItem[] = [
  { to: '/', label: '浏览', caption: 'BROWSE', icon: Image, end: true },
  { to: '/library', label: '收藏', caption: 'LIBRARY', icon: LayoutGrid },
]

function desktopLinkClass(isActive: boolean): string {
  return [
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
    isActive
      ? 'bg-accent-soft text-ink'
      : 'text-ink-muted hover:bg-surface-raised hover:text-ink',
  ].join(' ')
}

function mobileLinkClass(isActive: boolean): string {
  return [
    'flex flex-1 flex-col items-center gap-1 py-3 text-[11px] tracking-wide transition-colors',
    isActive ? 'text-ink' : 'text-ink-muted',
  ].join(' ')
}

export function AppShell() {
  useTheme()
  const hydrated = useHydrated()
  const [cloudOpen, setCloudOpen] = useState(false)
  const bookCount = useLibraryStore((state) => state.books.length)
  const categoryCount = useLibraryStore((state) => state.categories.length)

  return (
    <div className="min-h-screen">
      <div className="mx-auto flex min-h-screen max-w-shell">
        <aside className="hidden w-60 shrink-0 flex-col border-r border-line py-8 pr-6 md:flex">
          <div className="px-3">
            <p className="note-label">MY SPATIAL</p>
            <p className="mt-1 font-latin text-2xl font-medium leading-none tracking-[0.14em]">
              Library
            </p>
          </div>

          <nav aria-label="主导航" className="mt-10 flex flex-col gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => desktopLinkClass(isActive)}
              >
                <item.icon size={17} strokeWidth={1.6} aria-hidden="true" />
                <span>{item.label}</span>
                <span className="ml-auto text-[10px] tracking-[0.14em] text-ink-muted">
                  {item.caption}
                </span>
              </NavLink>
            ))}
          </nav>

          <div className="mt-auto px-3 text-xs leading-6 text-ink-muted">
            <p className="tabular-nums">本地照片 {bookCount} 张</p>
            <p className="tabular-nums">分类 {categoryCount} 组</p>
            <p className="mt-1">{hydrated ? '本地缓存已就绪' : '正在读取本地缓存…'}</p>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 md:px-8 md:py-5">
            <div className="min-w-0">
              <p className="note-label hidden sm:block">PERSONAL SPATIAL LIBRARY</p>
              <h1 className="brand-en mt-1 truncate text-[19px] leading-none tracking-[0.16em] sm:text-xl sm:tracking-[0.18em] lg:text-3xl lg:tracking-[0.24em]">
                MY SPATIAL LIBRARY
              </h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 text-xs text-ink-muted lg:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
                {hydrated ? '本地缓存就绪' : '正在载入'}
              </div>
              <ThemeSwitcher />
              <CloudSyncBadge onClick={() => setCloudOpen(true)} />
            </div>
          </header>

          <main className="flex-1 px-5 pb-24 pt-8 md:px-8 md:pb-10 md:pt-10">
            <Outlet />
          </main>
        </div>
      </div>

      <nav
        aria-label="移动端导航"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface md:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => mobileLinkClass(isActive)}
          >
            <item.icon size={18} strokeWidth={1.6} aria-hidden="true" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {cloudOpen ? (
        <Suspense fallback={null}>
          <CloudSyncPanel open onClose={() => setCloudOpen(false)} />
        </Suspense>
      ) : null}
    </div>
  )
}
