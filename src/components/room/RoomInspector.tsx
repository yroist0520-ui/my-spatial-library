import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { createPlacement, createShelfLevel } from '../../domain/factories'
import type { Room, Transform } from '../../domain/types'
import { useLibraryStore } from '../../store/libraryStore'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../uiClasses'
import type { RoomSelection } from './selection'

interface RoomInspectorProps {
  room: Room
  selection: RoomSelection | null
  onSelect: (selection: RoomSelection) => void
}

function NumberField({
  label,
  value,
  step = 0.1,
  onChange,
}: {
  label: string
  value: number
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className={labelClass}>{label}</span>
      <input
        type="number"
        step={step}
        className={`${inputClass} mt-1`}
        value={Number(value.toFixed(2))}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

function TransformFields({
  position,
  rotation,
  scale,
  onChange,
}: {
  position: Transform
  rotation: Transform
  scale: Transform
  onChange: (next: {
    position: Transform
    rotation: Transform
    scale: Transform
  }) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <NumberField
        label="X"
        value={position.x}
        onChange={(x) => onChange({ position: { ...position, x }, rotation, scale })}
      />
      <NumberField
        label="Y"
        value={position.y}
        onChange={(y) => onChange({ position: { ...position, y }, rotation, scale })}
      />
      <NumberField
        label="Z"
        value={position.z}
        onChange={(z) => onChange({ position: { ...position, z }, rotation, scale })}
      />
      <NumberField
        label="旋转 Y"
        value={rotation.y}
        step={0.05}
        onChange={(y) => onChange({ position, rotation: { ...rotation, y }, scale })}
      />
      <NumberField
        label="缩放 X"
        value={scale.x}
        onChange={(x) => onChange({ position, rotation, scale: { ...scale, x } })}
      />
      <NumberField
        label="缩放 Y"
        value={scale.y}
        onChange={(y) => onChange({ position, rotation, scale: { ...scale, y } })}
      />
    </div>
  )
}

export function RoomInspector({ room, selection, onSelect }: RoomInspectorProps) {
  const books = useLibraryStore((state) => state.books)
  const categories = useLibraryStore((state) => state.categories)
  const shelves = useLibraryStore((state) => state.shelves)
  const sceneObjects = useLibraryStore((state) => state.sceneObjects)
  const placements = useLibraryStore((state) => state.placements)
  const assets = useLibraryStore((state) => state.assets)

  const updateRoom = useLibraryStore((state) => state.updateRoom)
  const updateBook = useLibraryStore((state) => state.updateBook)
  const updateShelf = useLibraryStore((state) => state.updateShelf)
  const removeShelf = useLibraryStore((state) => state.removeShelf)
  const addShelfLevel = useLibraryStore((state) => state.addShelfLevel)
  const updateShelfLevel = useLibraryStore((state) => state.updateShelfLevel)
  const removeShelfLevel = useLibraryStore((state) => state.removeShelfLevel)
  const updateSceneObject = useLibraryStore((state) => state.updateSceneObject)
  const removeSceneObject = useLibraryStore((state) => state.removeSceneObject)
  const addPlacement = useLibraryStore((state) => state.addPlacement)
  const updatePlacement = useLibraryStore((state) => state.updatePlacement)
  const removePlacement = useLibraryStore((state) => state.removePlacement)
  const arrangeShelfLevel = useLibraryStore((state) => state.arrangeShelfLevel)
  const movePlacementToLevel = useLibraryStore((state) => state.movePlacementToLevel)

  const [bookToPlace, setBookToPlace] = useState('')

  const selectedShelf =
    selection?.kind === 'shelf' ? shelves.find((shelf) => shelf.id === selection.id) : undefined
  const selectedLevel =
    selectedShelf && selection?.kind === 'shelf'
      ? selectedShelf.levels.find((level) => level.id === selection.levelId)
      : undefined
  const selectedObject =
    selection?.kind === 'object'
      ? sceneObjects.find((object) => object.id === selection.id)
      : undefined
  const selectedPlacement =
    selection?.kind === 'placement'
      ? placements.find((placement) => placement.id === selection.id)
      : undefined
  const stickerAssets = assets.filter((asset) => asset.kind === 'sticker')

  const activeLevelId = selection?.kind === 'shelf' ? selection.levelId ?? null : null
  useEffect(() => {
    setBookToPlace('')
  }, [activeLevelId])

  function handlePlaceBook(): void {
    if (!selectedShelf || !selectedLevel || !bookToPlace) {
      return
    }
    const count = placements.filter((placement) => placement.levelId === selectedLevel.id).length
    const placement = createPlacement({
      bookId: bookToPlace,
      roomId: room.id,
      shelfId: selectedShelf.id,
      levelId: selectedLevel.id,
      order: count,
    })
    addPlacement(placement)
    arrangeShelfLevel(selectedShelf.id, selectedLevel.id)
    onSelect({ kind: 'placement', id: placement.id })
  }

  if (selection?.kind === 'shelf' && selectedShelf) {
    return (
      <div className="space-y-5">
        <div>
          <p className="note-label">SHELF</p>
          <h3 className="mt-2 font-display text-xl">{selectedShelf.name}</h3>
        </div>
        <div>
          <label className={labelClass} htmlFor="shelf-name">
            名称
          </label>
          <input
            id="shelf-name"
            className={`${inputClass} mt-2`}
            value={selectedShelf.name}
            onChange={(event) => updateShelf(selectedShelf.id, { name: event.target.value })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className={labelClass}>颜色</span>
            <input
              type="color"
              className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
              value={selectedShelf.color}
              onChange={(event) => updateShelf(selectedShelf.id, { color: event.target.value })}
            />
          </label>
          <NumberField
            label="图层"
            step={1}
            value={selectedShelf.layer}
            onChange={(layer) => updateShelf(selectedShelf.id, { layer })}
          />
        </div>
        <TransformFields
          position={selectedShelf.position}
          rotation={selectedShelf.rotation}
          scale={selectedShelf.scale}
          onChange={(next) => updateShelf(selectedShelf.id, next)}
        />

        <div className="border-t border-line pt-4">
          <div className="flex items-baseline justify-between">
            <p className="note-label">LEVELS</p>
            <button
              type="button"
              className="text-xs text-accent"
              onClick={() =>
                addShelfLevel(
                  selectedShelf.id,
                  createShelfLevel({
                    name: `第 ${selectedShelf.levels.length + 1} 层`,
                    height: Math.max(...selectedShelf.levels.map((level) => level.height)) + 0.45,
                  }),
                )
              }
            >
              添加隔层
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {selectedShelf.levels.map((level) => {
              const category = categories.find((item) => item.id === level.categoryId)
              const active = selectedLevel?.id === level.id
              return (
                <button
                  key={level.id}
                  type="button"
                  onClick={() => onSelect({ kind: 'shelf', id: selectedShelf.id, levelId: level.id })}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                    active ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent'
                  }`}
                >
                  <span>{level.name}</span>
                  <span className="text-xs text-ink-muted">{category?.name ?? '未分类'}</span>
                </button>
              )
            })}
          </div>
        </div>

        {selectedLevel ? (
          <div className="rounded-xl border border-line bg-surface-raised p-4">
            <p className="note-label">SELECTED LEVEL</p>
            <div className="mt-3 grid gap-3">
              <label className="block">
                <span className={labelClass}>标题</span>
                <input
                  className={`${inputClass} mt-1`}
                  value={selectedLevel.name}
                  onChange={(event) =>
                    updateShelfLevel(selectedShelf.id, selectedLevel.id, {
                      name: event.target.value,
                    })
                  }
                />
              </label>
              <label className="block">
                <span className={labelClass}>分类</span>
                <select
                  className={`${inputClass} mt-1`}
                  value={selectedLevel.categoryId ?? ''}
                  onChange={(event) =>
                    updateShelfLevel(selectedShelf.id, selectedLevel.id, {
                      categoryId: event.target.value || null,
                    })
                  }
                >
                  <option value="">未分类</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className={labelClass}>层板颜色</span>
                  <input
                    type="color"
                    className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
                    value={selectedLevel.color ?? selectedShelf.color}
                    onChange={(event) =>
                      updateShelfLevel(selectedShelf.id, selectedLevel.id, {
                        color: event.target.value,
                      })
                    }
                  />
                </label>
                <NumberField
                  label="间距"
                  step={0.005}
                  value={selectedLevel.gap ?? 0.01}
                  onChange={(gap) => {
                    updateShelfLevel(selectedShelf.id, selectedLevel.id, { gap: Math.max(0, gap) })
                    arrangeShelfLevel(selectedShelf.id, selectedLevel.id)
                  }}
                />
              </div>
              <NumberField
                label="高度"
                value={selectedLevel.height}
                onChange={(height) =>
                  updateShelfLevel(selectedShelf.id, selectedLevel.id, { height })
                }
              />
              <label className="block">
                <span className={labelClass}>背景图</span>
                <select
                  className={`${inputClass} mt-1`}
                  value={selectedLevel.backgroundAssetId ?? ''}
                  onChange={(event) =>
                    updateShelfLevel(selectedShelf.id, selectedLevel.id, {
                      backgroundAssetId: event.target.value || null,
                    })
                  }
                >
                  <option value="">无背景</option>
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => arrangeShelfLevel(selectedShelf.id, selectedLevel.id)}
              >
                整理本层排列
              </button>
              <div>
                <span className={labelClass}>摆放书籍</span>
                {books.length === 0 ? (
                  <p className="mt-2 text-xs leading-5 text-ink-muted">
                    还没有藏书。<Link to="/library" className="text-accent">前往 2D 藏书</Link> 添加。
                  </p>
                ) : (
                  <div className="mt-2 flex gap-2">
                    <select
                      aria-label="选择要摆放的书籍"
                      className={inputClass}
                      value={bookToPlace}
                      onChange={(event) => setBookToPlace(event.target.value)}
                    >
                      <option value="">选择书籍</option>
                      {books.map((book) => (
                        <option key={book.id} value={book.id}>
                          {book.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={primaryButtonClass}
                      disabled={!bookToPlace}
                      onClick={handlePlaceBook}
                    >
                      摆放
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => {
                  removeShelfLevel(selectedShelf.id, selectedLevel.id)
                  onSelect({ kind: 'shelf', id: selectedShelf.id })
                }}
              >
                删除此隔层
              </button>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => {
            removeShelf(selectedShelf.id)
            onSelect({ kind: 'room' })
          }}
        >
          删除书架
        </button>
      </div>
    )
  }

  if (selection?.kind === 'object' && selectedObject) {
    return (
      <div className="space-y-5">
        <div>
          <p className="note-label">OBJECT</p>
          <h3 className="mt-2 font-display text-xl">{selectedObject.name}</h3>
        </div>
        <div>
          <label className={labelClass} htmlFor="object-name">
            名称
          </label>
          <input
            id="object-name"
            className={`${inputClass} mt-2`}
            value={selectedObject.name}
            onChange={(event) =>
              updateSceneObject(selectedObject.id, { name: event.target.value })
            }
          />
        </div>
        <label className="block">
          <span className={labelClass}>颜色 / 材质</span>
          <input
            type="color"
            className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
            value={selectedObject.color}
            onChange={(event) =>
              updateSceneObject(selectedObject.id, { color: event.target.value })
            }
          />
        </label>
        {selectedObject.kind === 'sticker' ? (
          <div>
            <label className={labelClass} htmlFor="object-sticker-asset">
              贴纸图片
            </label>
            <select
              id="object-sticker-asset"
              className={`${inputClass} mt-2`}
              value={selectedObject.assetId ?? ''}
              onChange={(event) =>
                updateSceneObject(selectedObject.id, { assetId: event.target.value || null })
              }
            >
              <option value="">纯色贴纸</option>
              {stickerAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs text-ink-muted">
              贴纸图片来自素材库，可先在 DIY 工作室上传。
            </p>
          </div>
        ) : null}
        <TransformFields
          position={selectedObject.position}
          rotation={selectedObject.rotation}
          scale={selectedObject.scale}
          onChange={(next) => updateSceneObject(selectedObject.id, next)}
        />
        <div className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedObject.visible}
              onChange={(event) =>
                updateSceneObject(selectedObject.id, { visible: event.target.checked })
              }
            />
            可见
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={selectedObject.locked}
              onChange={(event) =>
                updateSceneObject(selectedObject.id, { locked: event.target.checked })
              }
            />
            锁定
          </label>
        </div>
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => {
            removeSceneObject(selectedObject.id)
            onSelect({ kind: 'room' })
          }}
        >
          删除物件
        </button>
      </div>
    )
  }

  if (selection?.kind === 'placement' && selectedPlacement) {
    const placement = selectedPlacement
    const book = books.find((item) => item.id === placement.bookId)
    const shelf = shelves.find((item) => item.id === placement.shelfId)
    const level = shelf?.levels.find((item) => item.id === placement.levelId)
    const siblings = placements
      .filter(
        (item) => item.shelfId === placement.shelfId && item.levelId === placement.levelId,
      )
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    const siblingIndex = siblings.findIndex((item) => item.id === placement.id)

    function shiftPlacement(direction: -1 | 1): void {
      if (!shelf || !level) {
        return
      }
      const targetIndex = siblingIndex + direction
      const neighbor = siblings[targetIndex]
      if (!neighbor) {
        return
      }
      const currentOrder = placement.order ?? siblingIndex
      const neighborOrder = neighbor.order ?? targetIndex
      updatePlacement(placement.id, { order: neighborOrder })
      updatePlacement(neighbor.id, { order: currentOrder })
      arrangeShelfLevel(shelf.id, level.id)
    }

    return (
      <div className="space-y-5">
        <div>
          <p className="note-label">BOOK PLACEMENT</p>
          <h3 className="mt-2 font-display text-xl">{book ? book.name ?? book.title : '已删除的书籍'}</h3>
          <p className="mt-1 text-sm text-ink-muted">
            {shelf?.name ?? '未知书架'} · {level?.name ?? '未知隔层'}
          </p>
        </div>
        {book && shelf ? (
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="倾斜角（度）"
              step={0.5}
              value={book.tilt ?? 0}
              onChange={(tilt) => updateBook(book.id, { tilt })}
            />
            <NumberField
              label="厚度"
              step={0.01}
              value={book.thickness ?? 0.16}
              onChange={(thickness) => {
                updateBook(book.id, { thickness: Math.max(0.05, thickness) })
                arrangeShelfLevel(shelf.id, level?.id ?? '')
              }}
            />
          </div>
        ) : null}
        <TransformFields
          position={placement.position}
          rotation={placement.rotation}
          scale={placement.scale}
          onChange={(next) => updatePlacement(placement.id, next)}
        />
        <div className="flex gap-2">
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={siblingIndex <= 0}
            onClick={() => shiftPlacement(-1)}
          >
            左移
          </button>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={siblingIndex < 0 || siblingIndex >= siblings.length - 1}
            onClick={() => shiftPlacement(1)}
          >
            右移
          </button>
        </div>
        {shelf ? (
          <label className="block">
            <span className={labelClass}>移动到其他隔层</span>
            <select
              className={`${inputClass} mt-1`}
              value={shelf.id && level ? `${shelf.id}|${level.id}` : ''}
              onChange={(event) => {
                const [targetShelfId, targetLevelId] = event.target.value.split('|')
                if (targetShelfId && targetLevelId) {
                  movePlacementToLevel(placement.id, targetShelfId, targetLevelId)
                }
              }}
            >
              <option value="">选择目标隔层</option>
              {shelves.map((shelfItem) =>
                shelfItem.levels.map((levelItem) => (
                  <option key={levelItem.id} value={`${shelfItem.id}|${levelItem.id}`}>
                    {shelfItem.name} · {levelItem.name}
                  </option>
                )),
              )}
            </select>
          </label>
        ) : null}
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => {
            removePlacement(placement.id)
            onSelect({ kind: 'room' })
          }}
        >
          从书房移除这本书
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="note-label">ROOM</p>
        <h3 className="mt-2 font-display text-xl">房间设置</h3>
      </div>
      <div>
        <label className={labelClass} htmlFor="room-name">
          名称
        </label>
        <input
          id="room-name"
          className={`${inputClass} mt-2`}
          value={room.name}
          onChange={(event) => updateRoom(room.id, { name: event.target.value })}
        />
      </div>
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: '墙面', key: 'wallColor' as const, value: room.wallColor },
          { label: '地板', key: 'floorColor' as const, value: room.floorColor },
          { label: '天花板', key: 'ceilingColor' as const, value: room.ceilingColor },
        ].map((item) => (
          <label key={item.key} className="block">
            <span className={labelClass}>{item.label}</span>
            <input
              type="color"
              className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
              value={item.value}
              onChange={(event) => updateRoom(room.id, { [item.key]: event.target.value })}
            />
          </label>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <NumberField
          label="宽"
          value={room.width}
          onChange={(width) => updateRoom(room.id, { width })}
        />
        <NumberField
          label="深"
          value={room.depth}
          onChange={(depth) => updateRoom(room.id, { depth })}
        />
        <NumberField
          label="高"
          value={room.height}
          onChange={(height) => updateRoom(room.id, { height })}
        />
      </div>
      <label className="block">
        <span className={labelClass}>灯光</span>
        <select
          className={`${inputClass} mt-2`}
          value={room.lightPreset}
          onChange={(event) => updateRoom(room.id, { lightPreset: event.target.value })}
        >
          <option value="daylight">自然光</option>
          <option value="warm">暖光</option>
        </select>
      </label>
      <p className="text-xs leading-6 text-ink-muted">
        点击场景中的书架、隔层、书籍或物件即可编辑；拖动控制柄可改变位置、旋转与缩放。
      </p>
    </div>
  )
}
