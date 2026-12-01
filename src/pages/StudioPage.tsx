import {
  ArrowDown,
  ArrowUp,
  Copy,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Library,
  Lock,
  Redo2,
  Sparkles,
  Sticker,
  Trash2,
  Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AssetLibrary } from '../components/studio/AssetLibrary'
import { StudioCanvas } from '../components/studio/StudioCanvas'
import { StudioInspector } from '../components/studio/StudioInspector'
import { secondaryButtonClass } from '../components/uiClasses'
import { createSceneObject } from '../domain/factories'
import type { Asset, LibrarySnapshot, SceneObject, SceneObjectKind } from '../domain/types'
import { useAutoSaveStatus } from '../hooks/useAutoSaveStatus'
import { useLibraryStore } from '../store/libraryStore'

// 简化 DIY：只保留贴纸与简单装饰，复杂的室内装修物件不再提供新增入口
const objectButtons: Array<{
  kind: SceneObjectKind
  label: string
  icon: typeof Sparkles
}> = [
  { kind: 'sticker', label: '贴纸', icon: Sticker },
  { kind: 'decor', label: '摆件', icon: Sparkles },
]

export function StudioPage() {
  const rooms = useLibraryStore((state) => state.rooms)
  const sceneObjects = useLibraryStore((state) => state.sceneObjects)
  const versions = useLibraryStore((state) => state.versions)
  const backgroundId = useLibraryStore((state) => state.studioBackgroundAssetId)
  const ensureDefaultRoom = useLibraryStore((state) => state.ensureDefaultRoom)
  const addSceneObject = useLibraryStore((state) => state.addSceneObject)
  const updateSceneObject = useLibraryStore((state) => state.updateSceneObject)
  const removeSceneObject = useLibraryStore((state) => state.removeSceneObject)
  const updateRoom = useLibraryStore((state) => state.updateRoom)
  const setStudioBackgroundAssetId = useLibraryStore((state) => state.setStudioBackgroundAssetId)
  const getStudioSnapshot = useLibraryStore((state) => state.getStudioSnapshot)
  const applyStudioSnapshot = useLibraryStore((state) => state.applyStudioSnapshot)
  const saveVersion = useLibraryStore((state) => state.saveVersion)
  const restoreVersion = useLibraryStore((state) => state.restoreVersion)

  const autoSave = useAutoSaveStatus()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [history, setHistory] = useState<LibrarySnapshot[]>([])
  const [future, setFuture] = useState<LibrarySnapshot[]>([])

  useEffect(() => {
    if (rooms.length === 0) {
      ensureDefaultRoom()
    }
  }, [ensureDefaultRoom, rooms.length])

  const room = rooms[0]
  const selected = sceneObjects.find((object) => object.id === selectedId) ?? null

  const pushHistory = useCallback(() => {
    const snapshot = getStudioSnapshot()
    setHistory((items) => [...items.slice(-49), snapshot])
    setFuture([])
  }, [getStudioSnapshot])

  const undo = useCallback(() => {
    const previous = history[history.length - 1]
    if (!previous) {
      return
    }
    const current = getStudioSnapshot()
    setHistory((items) => items.slice(0, -1))
    setFuture((items) => [...items, current])
    applyStudioSnapshot(previous)
    setSelectedId(null)
  }, [applyStudioSnapshot, getStudioSnapshot, history])

  const redo = useCallback(() => {
    const next = future[future.length - 1]
    if (!next) {
      return
    }
    const current = getStudioSnapshot()
    setFuture((items) => items.slice(0, -1))
    setHistory((items) => [...items, current])
    applyStudioSnapshot(next)
    setSelectedId(null)
  }, [applyStudioSnapshot, getStudioSnapshot, future])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'z') {
        return
      }
      event.preventDefault()
      if (event.shiftKey) {
        redo()
      } else {
        undo()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [redo, undo])

  if (!room) {
    return (
      <section className="surface-card p-10 text-center text-sm text-ink-muted">
        正在准备创作空间…
      </section>
    )
  }

  function addObject(kind: SceneObjectKind): void {
    pushHistory()
    const object = createSceneObject({
      roomId: room.id,
      kind,
      name: kind === 'sticker' ? '新贴纸' : undefined,
      position: { x: 400, y: 0, z: 300 },
      size: { width: 140, height: 140 },
      layer: sceneObjects.length + 1,
    })
    addSceneObject(object)
    setSelectedId(object.id)
  }

  function useAsset(asset: Asset): void {
    pushHistory()
    const object = createSceneObject({
      roomId: room.id,
      kind: asset.kind === 'sticker' ? 'sticker' : 'decor',
      name: asset.name,
      assetId: asset.id,
      position: { x: 420, y: 0, z: 320 },
      size: { width: 180, height: 180 },
      layer: sceneObjects.length + 1,
    })
    addSceneObject(object)
    setSelectedId(object.id)
  }

  function setBackground(asset: Asset): void {
    pushHistory()
    setStudioBackgroundAssetId(asset.id)
  }

  function updateSelected(patch: Partial<SceneObject>): void {
    if (!selected) {
      return
    }
    pushHistory()
    updateSceneObject(selected.id, patch)
  }

  function duplicateSelected(): void {
    if (!selected) {
      return
    }
    pushHistory()
    const copy = createSceneObject({
      ...selected,
      name: `${selected.name} 副本`,
      position: { ...selected.position, x: selected.position.x + 24, z: selected.position.z + 24 },
      layer: selected.layer + 1,
    })
    addSceneObject(copy)
    setSelectedId(copy.id)
  }

  function deleteSelected(): void {
    if (!selected) {
      return
    }
    pushHistory()
    removeSceneObject(selected.id)
    setSelectedId(null)
  }

  function changeLayer(delta: number): void {
    if (!selected) {
      return
    }
    updateSelected({ layer: selected.layer + delta })
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="note-label">DIY STUDIO</p>
          <h2 className="mt-2 font-display text-3xl tracking-tight">创作</h2>
          <p className="mt-2 text-sm leading-7 text-ink-muted">
            自由布置贴纸与简单装饰，调整书架与房间。所有改动自动保存在本地，也可以手动保存版本后随时恢复。
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/library" className={secondaryButtonClass}>
            <span className="inline-flex items-center gap-2">
              <Library size={15} strokeWidth={1.6} />
              2D 藏书
            </span>
          </Link>
          <Link to="/room" className={secondaryButtonClass}>
            3D 书房
          </Link>
        </div>
      </div>

      <div className="surface-card flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={undo}
          disabled={history.length === 0}
        >
          <span className="inline-flex items-center gap-2">
            <Undo2 size={15} strokeWidth={1.6} />
            撤销
          </span>
        </button>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={redo}
          disabled={future.length === 0}
        >
          <span className="inline-flex items-center gap-2">
            <Redo2 size={15} strokeWidth={1.6} />
            恢复
          </span>
        </button>
        <div className="mx-1 h-6 w-px bg-line" />
        {objectButtons.map((item) => (
          <button
            key={item.kind}
            type="button"
            className={secondaryButtonClass}
            onClick={() => addObject(item.kind)}
          >
            <span className="inline-flex items-center gap-2">
              <item.icon size={15} strokeWidth={1.6} />
              {item.label}
            </span>
          </button>
        ))}
        <div className="mx-1 h-6 w-px bg-line" />
        {[
          { label: '上移图层', icon: ArrowUp, action: () => changeLayer(1) },
          { label: '下移图层', icon: ArrowDown, action: () => changeLayer(-1) },
          { label: '水平翻转', icon: FlipHorizontal, action: () => updateSelected({ flipX: !selected?.flipX }) },
          { label: '垂直翻转', icon: FlipVertical, action: () => updateSelected({ flipY: !selected?.flipY }) },
          { label: '复制', icon: Copy, action: duplicateSelected },
          {
            label: '锁定',
            icon: Lock,
            action: () => updateSelected({ locked: !selected?.locked }),
          },
          {
            label: '隐藏',
            icon: EyeOff,
            action: () => updateSelected({ visible: !selected?.visible }),
          },
          { label: '删除', icon: Trash2, action: deleteSelected },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            aria-label={item.label}
            title={item.label}
            className="rounded-xl border border-line bg-surface p-2 text-ink-muted transition-colors hover:border-accent hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            disabled={!selected}
            onClick={item.action}
          >
            <item.icon size={15} strokeWidth={1.6} />
          </button>
        ))}
        <p className="ml-auto text-xs text-ink-muted">
          自动保存{autoSave === 'saving' ? '中…' : '已同步'}
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[260px_minmax(0,1fr)_300px]">
        <div className="h-[72vh] min-h-[520px]">
          <AssetLibrary onUseAsset={useAsset} onSetBackground={setBackground} />
        </div>
        <div className="h-[72vh] min-h-[520px]">
          <StudioCanvas
            room={room}
            objects={sceneObjects.filter((object) => object.roomId === room.id)}
            backgroundAssetId={backgroundId}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onChange={(id, patch) => updateSceneObject(id, patch)}
            onBeforeChange={pushHistory}
          />
        </div>
        <StudioInspector
          room={room}
          object={selected}
          versions={versions}
          onRoomChange={(patch) => {
            pushHistory()
            updateRoom(room.id, patch)
          }}
          onObjectChange={updateSelected}
          onSaveVersion={(label) => saveVersion(label, room.id)}
          onRestoreVersion={(version) => {
            pushHistory()
            restoreVersion(version.id)
            setSelectedId(null)
          }}
        />
      </div>
    </section>
  )
}
