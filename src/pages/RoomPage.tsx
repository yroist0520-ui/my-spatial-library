import { Library, Plus, RotateCcw, Sparkles, Sticker } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookPreviewPanel } from '../components/room/BookPreviewPanel'
import { RoomInspector } from '../components/room/RoomInspector'
import { RoomScene } from '../components/room/RoomScene'
import type { RoomSelection, TransformMode } from '../components/room/selection'
import { secondaryButtonClass } from '../components/uiClasses'
import { createDefaultShelf, createSceneObject } from '../domain/factories'
import type { SceneObjectKind } from '../domain/types'
import { useLibraryStore } from '../store/libraryStore'

const transformModes: Array<{ value: TransformMode; label: string }> = [
  { value: 'translate', label: '移动' },
  { value: 'rotate', label: '旋转' },
  { value: 'scale', label: '缩放' },
]

// 简化 DIY：只保留贴纸与简单装饰，复杂的室内装修物件不再提供新增入口
const objectButtons: Array<{
  kind: SceneObjectKind
  label: string
  icon: typeof Sparkles
}> = [
  { kind: 'sticker', label: '贴纸', icon: Sticker },
  { kind: 'decor', label: '摆件', icon: Sparkles },
]

export function RoomPage() {
  const rooms = useLibraryStore((state) => state.rooms)
  const books = useLibraryStore((state) => state.books)
  const shelves = useLibraryStore((state) => state.shelves)
  const sceneObjects = useLibraryStore((state) => state.sceneObjects)
  const categories = useLibraryStore((state) => state.categories)
  const placements = useLibraryStore((state) => state.placements)
  const ensureDefaultRoom = useLibraryStore((state) => state.ensureDefaultRoom)
  const addShelf = useLibraryStore((state) => state.addShelf)
  const addSceneObject = useLibraryStore((state) => state.addSceneObject)

  const [selection, setSelection] = useState<RoomSelection>({ kind: 'room' })
  const [transformMode, setTransformMode] = useState<TransformMode>('translate')
  const [dragging, setDragging] = useState(false)
  const [viewKey, setViewKey] = useState(0)
  const [previewPlacementId, setPreviewPlacementId] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  useEffect(() => {
    if (rooms.length === 0) {
      ensureDefaultRoom()
    }
  }, [ensureDefaultRoom, rooms.length])

  // 预览打开时支持 Esc 关闭
  useEffect(() => {
    if (!previewOpen) {
      return
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        setPreviewOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [previewOpen])

  const previewPlacement = previewPlacementId
    ? placements.find((placement) => placement.id === previewPlacementId) ?? null
    : null
  const previewBook = previewPlacement
    ? books.find((book) => book.id === previewPlacement.bookId) ?? null
    : null

  const room = rooms[0]

  if (!room) {
    return (
      <section className="surface-card p-10 text-center text-sm text-ink-muted">
        正在准备书房…
      </section>
    )
  }

  function handleAddShelf(): void {
    const shelf = createDefaultShelf(room.id, shelves.length)
    addShelf(shelf)
    setSelection({ kind: 'shelf', id: shelf.id })
  }

  function handleAddObject(kind: SceneObjectKind): void {
    const count = sceneObjects.length
    const object = createSceneObject({
      roomId: room.id,
      kind,
      position: {
        x: -1 + (count % 3) * 1.2,
        y: 0,
        z: 1 + Math.floor(count / 3) * 0.9,
      },
      layer: 10 + count,
    })
    addSceneObject(object)
    setSelection({ kind: 'object', id: object.id })
  }

  function handlePreviewBook(placementId: string): void {
    setPreviewPlacementId(placementId)
    setPreviewOpen(true)
  }

  function handlePreviewClose(): void {
    setPreviewOpen(false)
  }

  function handlePreviewExited(): void {
    setPreviewPlacementId(null)
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="note-label">3D ROOM</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight">书房</h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-ink-muted">
            拖动画面旋转视角，滚轮缩放，右键平移。点击书架、隔层或物件即可编辑，
            点击书籍可直接放大预览。照片与 2D 照片管理共用同一份数据。
          </p>
        </div>
        <Link to="/library" className={secondaryButtonClass}>
          <span className="inline-flex items-center gap-2">
            <Library size={16} strokeWidth={1.6} />
            2D 照片管理
          </span>
        </Link>
      </div>

      <div className="surface-card flex flex-wrap items-center gap-2 p-3">
        <button type="button" className={secondaryButtonClass} onClick={handleAddShelf}>
          <span className="inline-flex items-center gap-2">
            <Plus size={16} strokeWidth={1.6} />
            添加书架
          </span>
        </button>
        {objectButtons.map((item) => (
          <button
            key={item.kind}
            type="button"
            className={secondaryButtonClass}
            onClick={() => handleAddObject(item.kind)}
          >
            <span className="inline-flex items-center gap-2">
              <item.icon size={16} strokeWidth={1.6} />
              {item.label}
            </span>
          </button>
        ))}
        <div className="mx-1 h-6 w-px bg-line" />
        <div className="flex gap-1 rounded-xl border border-line bg-surface-raised p-1">
          {transformModes.map((mode) => (
            <button
              key={mode.value}
              type="button"
              aria-pressed={transformMode === mode.value}
              onClick={() => setTransformMode(mode.value)}
              className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${
                transformMode === mode.value
                  ? 'bg-surface text-ink'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => setViewKey((value) => value + 1)}
        >
          <span className="inline-flex items-center gap-2">
            <RotateCcw size={16} strokeWidth={1.6} />
            重置视角
          </span>
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative h-[60vh] min-h-[460px] overflow-hidden">
          <RoomScene
            key={viewKey}
            room={room}
            selection={selection}
            onSelect={setSelection}
            transformMode={transformMode}
            dragging={dragging}
            onDraggingChange={setDragging}
            previewPlacementId={previewPlacementId}
            previewOpen={previewOpen}
            onPreviewBook={handlePreviewBook}
            onPreviewClose={handlePreviewClose}
            onPreviewExited={handlePreviewExited}
          />
          {previewOpen && previewBook ? (
            <BookPreviewPanel
              book={previewBook}
              categories={categories}
              onClose={handlePreviewClose}
            />
          ) : null}
        </div>
        <aside className="surface-card max-h-[70vh] overflow-y-auto p-5">
          <RoomInspector room={room} selection={selection} onSelect={setSelection} />
        </aside>
      </div>
    </section>
  )
}
