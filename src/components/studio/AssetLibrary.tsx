import { FolderCog, Replace, Star, Trash2, Upload } from 'lucide-react'
import { useMemo, useRef, useState, type ChangeEvent } from 'react'
import type { Asset, AssetKind } from '../../domain/types'
import { useAutoSaveStatus } from '../../hooks/useAutoSaveStatus'
import { deleteAssetFile, replaceAssetFile, saveAssetFile } from '../../storage/assets'
import { useLibraryStore } from '../../store/libraryStore'
import { Modal } from '../Modal'
import { inputClass, labelClass, secondaryButtonClass } from '../uiClasses'
import { AssetThumb } from './AssetThumb'

interface AssetLibraryProps {
  onUseAsset: (asset: Asset) => void
  onSetBackground: (asset: Asset) => void
}

const kindLabels: Record<AssetKind, string> = {
  cover: '封面',
  photo: '照片',
  thumbnail: '缩略图',
  sticker: '贴纸',
  background: '背景',
  material: '材质',
}

export function AssetLibrary({ onUseAsset, onSetBackground }: AssetLibraryProps) {
  const assets = useLibraryStore((state) => state.assets)
  const addAsset = useLibraryStore((state) => state.addAsset)
  const updateAsset = useLibraryStore((state) => state.updateAsset)
  const removeAsset = useLibraryStore((state) => state.removeAsset)
  const backgroundId = useLibraryStore((state) => state.studioBackgroundAssetId)
  const autoSave = useAutoSaveStatus()

  const [uploadKind, setUploadKind] = useState<AssetKind>('sticker')
  const [category, setCategory] = useState('装饰')
  const [kindFilter, setKindFilter] = useState<'all' | AssetKind>('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [error, setError] = useState('')
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false)
  const [renamingCategory, setRenamingCategory] = useState('')
  const [renameValue, setRenameValue] = useState('')
  const [replaceTarget, setReplaceTarget] = useState<string | null>(null)

  const uploadRef = useRef<HTMLInputElement>(null)
  const replaceRef = useRef<HTMLInputElement>(null)

  const categories = useMemo(
    () => Array.from(new Set(assets.map((asset) => asset.category).filter(Boolean))).sort(),
    [assets],
  )

  const filtered = useMemo(
    () =>
      assets.filter((asset) => {
        if (kindFilter !== 'all' && asset.kind !== kindFilter) return false
        if (favoritesOnly && !asset.favorite) return false
        if (categoryFilter !== 'all' && asset.category !== categoryFilter) return false
        return true
      }),
    [assets, categoryFilter, favoritesOnly, kindFilter],
  )

  async function handleUpload(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? [])
    setError('')
    for (const file of files) {
      try {
        const asset = await saveAssetFile(file, uploadKind)
        addAsset({ ...asset, category: category.trim() })
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : '素材上传失败')
      }
    }
    event.target.value = ''
  }

  async function handleReplace(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0]
    const target = assets.find((asset) => asset.id === replaceTarget)
    if (!file || !target) {
      return
    }
    try {
      setError('')
      const updated = await replaceAssetFile(target, file)
      updateAsset(target.id, updated)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '素材替换失败')
    }
    setReplaceTarget(null)
    event.target.value = ''
  }

  async function handleDelete(asset: Asset): Promise<void> {
    if (!window.confirm(`确定删除素材「${asset.name}」吗？引用它的物件会保留但不再显示图片。`)) {
      return
    }
    await deleteAssetFile(asset.id)
    removeAsset(asset.id)
  }

  function applyCategoryRename(): void {
    if (!renamingCategory || !renameValue.trim()) {
      return
    }
    assets
      .filter((asset) => asset.category === renamingCategory)
      .forEach((asset) => updateAsset(asset.id, { category: renameValue.trim() }))
    if (categoryFilter === renamingCategory) {
      setCategoryFilter(renameValue.trim())
    }
    setRenamingCategory('')
    setRenameValue('')
  }

  function deleteCategory(name: string): void {
    if (!window.confirm(`删除分类「${name}」？该分类下的素材会变为未分类。`)) {
      return
    }
    assets
      .filter((asset) => asset.category === name)
      .forEach((asset) => updateAsset(asset.id, { category: '' }))
    if (categoryFilter === name) {
      setCategoryFilter('all')
    }
  }

  return (
    <aside className="surface-card flex h-full flex-col overflow-hidden">
      <div className="border-b border-line p-4">
        <div className="flex items-baseline justify-between">
          <div>
            <p className="note-label">ASSET LIBRARY</p>
            <h3 className="mt-1 font-display text-lg">素材库</h3>
          </div>
          <button
            type="button"
            aria-label="管理素材分类"
            className="rounded-lg p-2 text-ink-muted transition-colors hover:bg-surface-raised hover:text-ink"
            onClick={() => setCategoryManagerOpen(true)}
          >
            <FolderCog size={16} strokeWidth={1.6} />
          </button>
        </div>
        <p className="mt-2 text-xs text-ink-muted">
          {assets.length} 个素材 · 自动保存{autoSave === 'saving' ? '中…' : '已同步'}
        </p>
      </div>

      <div className="space-y-3 border-b border-line p-4">
        <div className="grid grid-cols-2 gap-2">
          <label>
            <span className={labelClass}>类型</span>
            <select
              className={`${inputClass} mt-1`}
              value={uploadKind}
              onChange={(event) => setUploadKind(event.target.value as AssetKind)}
            >
              {(Object.keys(kindLabels) as AssetKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {kindLabels[kind]}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={labelClass}>分类</span>
            <input
              className={`${inputClass} mt-1`}
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            />
          </label>
        </div>
        <button
          type="button"
          className={`${secondaryButtonClass} w-full`}
          onClick={() => uploadRef.current?.click()}
        >
          <span className="inline-flex items-center gap-2">
            <Upload size={15} strokeWidth={1.6} />
            批量上传素材
          </span>
        </button>
        <input
          ref={uploadRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleUpload}
        />
        {error ? <p className="text-xs text-red-700">{error}</p> : null}
      </div>

      <div className="flex flex-wrap gap-2 border-b border-line p-3">
        <button
          type="button"
          onClick={() => setKindFilter('all')}
          className={`rounded-lg px-2 py-1 text-xs ${kindFilter === 'all' ? 'bg-accent-soft' : 'text-ink-muted'}`}
        >
          全部
        </button>
        {(Object.keys(kindLabels) as AssetKind[]).map((kind) => (
          <button
            key={kind}
            type="button"
            onClick={() => setKindFilter(kind)}
            className={`rounded-lg px-2 py-1 text-xs ${kindFilter === kind ? 'bg-accent-soft' : 'text-ink-muted'}`}
          >
            {kindLabels[kind]}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={favoritesOnly}
          onClick={() => setFavoritesOnly((value) => !value)}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs ${favoritesOnly ? 'bg-accent-soft' : 'text-ink-muted'}`}
        >
          <Star size={12} strokeWidth={1.6} />
          收藏
        </button>
        <select
          aria-label="按分类筛选素材"
          className="rounded-lg border border-line bg-surface px-2 py-1 text-xs"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="all">全部分类</option>
          {categories.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-ink-muted">还没有匹配的素材。</p>
        ) : (
          filtered.map((asset) => (
            <div key={asset.id} className="rounded-xl border border-line bg-surface p-2">
              <div className="flex gap-3">
                <AssetThumb assetId={asset.id} name={asset.name} className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">{asset.name}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {kindLabels[asset.kind]} · {asset.category || '未分类'}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <button
                      type="button"
                      className="rounded-lg border border-line px-2 py-1 text-[11px] hover:border-accent"
                      onClick={() => onUseAsset(asset)}
                    >
                      放到画布
                    </button>
                    <button
                      type="button"
                      className="rounded-lg border border-line px-2 py-1 text-[11px] hover:border-accent"
                      onClick={() => onSetBackground(asset)}
                    >
                      设为背景
                    </button>
                    <button
                      type="button"
                      aria-label={`替换素材 ${asset.name}`}
                      className="rounded-lg border border-line p-1 text-ink-muted hover:border-accent"
                      onClick={() => {
                        setReplaceTarget(asset.id)
                        replaceRef.current?.click()
                      }}
                    >
                      <Replace size={12} strokeWidth={1.6} />
                    </button>
                    <button
                      type="button"
                      aria-label={`收藏素材 ${asset.name}`}
                      className="rounded-lg border border-line p-1 text-ink-muted hover:border-accent"
                      onClick={() => updateAsset(asset.id, { favorite: !asset.favorite })}
                    >
                      <Star
                        size={12}
                        strokeWidth={1.6}
                        fill={asset.favorite ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={`删除素材 ${asset.name}`}
                      className="rounded-lg border border-line p-1 text-ink-muted hover:border-accent"
                      onClick={() => handleDelete(asset)}
                    >
                      <Trash2 size={12} strokeWidth={1.6} />
                    </button>
                  </div>
                </div>
              </div>
              {backgroundId === asset.id ? (
                <p className="mt-2 text-[11px] text-accent">当前背景</p>
              ) : null}
            </div>
          ))
        )}
      </div>

      <input
        ref={replaceRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className="hidden"
        onChange={handleReplace}
      />

      <Modal
        open={categoryManagerOpen}
        title="素材分类管理"
        subtitle="重命名或删除分类，会同步更新该分类下的所有素材"
        onClose={() => setCategoryManagerOpen(false)}
      >
        <div className="space-y-3">
          {categories.length === 0 ? (
            <p className="text-sm text-ink-muted">上传素材时填写分类，即可在这里管理。</p>
          ) : (
            categories.map((name) => (
              <div key={name} className="flex items-center gap-2 rounded-xl border border-line p-3">
                <span className="flex-1 text-sm">{name}</span>
                <span className="text-xs text-ink-muted">
                  {assets.filter((asset) => asset.category === name).length} 个
                </span>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => {
                    setRenamingCategory(name)
                    setRenameValue(name)
                  }}
                >
                  重命名
                </button>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => deleteCategory(name)}
                >
                  删除
                </button>
              </div>
            ))
          )}
          {renamingCategory ? (
            <div className="rounded-xl border border-line bg-surface-raised p-3">
              <label className={labelClass} htmlFor="category-rename">
                新名称
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="category-rename"
                  className={inputClass}
                  value={renameValue}
                  onChange={(event) => setRenameValue(event.target.value)}
                />
                <button type="button" className={secondaryButtonClass} onClick={applyCategoryRename}>
                  保存
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </aside>
  )
}
