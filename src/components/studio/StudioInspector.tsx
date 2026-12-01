import { useState } from 'react'
import type { Room, SceneObject, SceneVersion } from '../../domain/types'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../uiClasses'

interface StudioInspectorProps {
  room: Room
  object: SceneObject | null
  versions: SceneVersion[]
  onRoomChange: (patch: Partial<Room>) => void
  onObjectChange: (patch: Partial<SceneObject>) => void
  onSaveVersion: (label: string) => void
  onRestoreVersion: (version: SceneVersion) => void
}

function NumberField({
  label,
  value,
  step = 1,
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

export function StudioInspector({
  room,
  object,
  versions,
  onRoomChange,
  onObjectChange,
  onSaveVersion,
  onRestoreVersion,
}: StudioInspectorProps) {
  const [versionLabel, setVersionLabel] = useState('')

  return (
    <aside className="surface-card max-h-[72vh] space-y-6 overflow-y-auto p-5">
      {object ? (
        <div className="space-y-4">
          <div>
            <p className="note-label">SELECTED OBJECT</p>
            <h3 className="mt-1 font-display text-lg">{object.name}</h3>
          </div>
          <div>
            <label className={labelClass} htmlFor="studio-object-name">
              名称
            </label>
            <input
              id="studio-object-name"
              className={`${inputClass} mt-1`}
              value={object.name}
              onChange={(event) => onObjectChange({ name: event.target.value })}
            />
          </div>
          <label className="block">
            <span className={labelClass}>颜色</span>
            <input
              type="color"
              className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
              value={object.color}
              onChange={(event) => onObjectChange({ color: event.target.value })}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="宽度"
              value={object.size?.width ?? 140}
              onChange={(width) =>
                onObjectChange({
                  size: { width, height: object.size?.height ?? 140 },
                })
              }
            />
            <NumberField
              label="高度"
              value={object.size?.height ?? 140}
              onChange={(height) =>
                onObjectChange({
                  size: { width: object.size?.width ?? 140, height },
                })
              }
            />
            <NumberField
              label="X"
              value={object.position.x}
              onChange={(x) => onObjectChange({ position: { ...object.position, x } })}
            />
            <NumberField
              label="Y"
              value={object.position.z}
              onChange={(z) => onObjectChange({ position: { ...object.position, z } })}
            />
            <NumberField
              label="旋转°"
              value={(object.rotation.z * 180) / Math.PI}
              onChange={(degrees) =>
                onObjectChange({
                  rotation: { ...object.rotation, z: (degrees * Math.PI) / 180 },
                })
              }
            />
            <NumberField label="图层" value={object.layer} onChange={(layer) => onObjectChange({ layer })} />
          </div>
          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={object.visible}
                onChange={(event) => onObjectChange({ visible: event.target.checked })}
              />
              可见
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={object.locked}
                onChange={(event) => onObjectChange({ locked: event.target.checked })}
              />
              锁定
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => onObjectChange({ flipX: !object.flipX })}
            >
              水平翻转
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => onObjectChange({ flipY: !object.flipY })}
            >
              垂直翻转
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <p className="note-label">ROOM</p>
            <h3 className="mt-1 font-display text-lg">房间设置</h3>
          </div>
          <div>
            <label className={labelClass} htmlFor="studio-room-name">
              名称
            </label>
            <input
              id="studio-room-name"
              className={`${inputClass} mt-1`}
              value={room.name}
              onChange={(event) => onRoomChange({ name: event.target.value })}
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
                  className="mt-1 h-10 w-full rounded-xl border border-line bg-surface p-1"
                  value={item.value}
                  onChange={(event) => onRoomChange({ [item.key]: event.target.value })}
                />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="宽" value={room.width} onChange={(width) => onRoomChange({ width })} />
            <NumberField label="深" value={room.depth} onChange={(depth) => onRoomChange({ depth })} />
            <NumberField label="高" value={room.height} onChange={(height) => onRoomChange({ height })} />
          </div>
          <label className="block">
            <span className={labelClass}>灯光</span>
            <select
              className={`${inputClass} mt-1`}
              value={room.lightPreset}
              onChange={(event) => onRoomChange({ lightPreset: event.target.value })}
            >
              <option value="daylight">自然光</option>
              <option value="warm">暖光</option>
            </select>
          </label>
          <p className="text-xs leading-6 text-ink-muted">
            在左侧素材库选择贴纸并放到画布，或直接添加家具与灯具。选中元素后可拖动、缩放、旋转和翻转。
          </p>
        </div>
      )}

      <div className="border-t border-line pt-5">
        <p className="note-label">VERSIONS</p>
        <div className="mt-3 flex gap-2">
          <input
            aria-label="版本名称"
            className={inputClass}
            placeholder="例如：周末布置"
            value={versionLabel}
            onChange={(event) => setVersionLabel(event.target.value)}
          />
          <button
            type="button"
            className={primaryButtonClass}
            onClick={() => {
              onSaveVersion(versionLabel.trim() || `版本 ${versions.length + 1}`)
              setVersionLabel('')
            }}
          >
            保存
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {versions.length === 0 ? (
            <p className="text-xs text-ink-muted">还没有手动保存的版本。</p>
          ) : (
            versions.map((version) => (
              <div
                key={version.id}
                className="flex items-center gap-2 rounded-xl border border-line px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{version.label}</p>
                  <p className="text-[11px] text-ink-muted">
                    {new Date(version.createdAt).toLocaleString('zh-CN')}
                  </p>
                </div>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => onRestoreVersion(version)}
                >
                  恢复
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  )
}
