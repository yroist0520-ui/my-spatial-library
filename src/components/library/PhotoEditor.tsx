import { useEffect, useState, type ChangeEvent } from 'react'
import {
  bookDescription,
  bookName,
  bookSpineColor,
  bookThickness,
  bookThumbnail,
  bookTilt,
} from '../../domain/photoMigration'
import { findBookPlacement } from '../../domain/placementInfo'
import type { Book, Category, Placement, Shelf } from '../../domain/types'
import { Modal } from '../Modal'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../uiClasses'
import { CoverImage } from './CoverImage'

interface PhotoEditorProps {
  open: boolean
  book: Book | null
  categories: Category[]
  shelves: Shelf[]
  placements: Placement[]
  onClose: () => void
  onSave: (book: Book) => void
  onDelete: (id: string) => void
  onReplace: (book: Book, file: File) => Promise<Book>
  onPlace: (bookId: string, shelfId: string, levelId: string) => void
  onUnplace: (bookId: string) => void
}

export function PhotoEditor({
  open,
  book,
  categories,
  shelves,
  placements,
  onClose,
  onSave,
  onDelete,
  onReplace,
  onPlace,
  onUnplace,
}: PhotoEditorProps) {
  const [draft, setDraft] = useState<Book | null>(book)
  const [error, setError] = useState('')
  const [targetShelfId, setTargetShelfId] = useState('')
  const [targetLevelId, setTargetLevelId] = useState('')

  useEffect(() => {
    if (open) {
      setDraft(book)
      setError('')
      setTargetShelfId('')
      setTargetLevelId('')
    }
  }, [book, open])

  async function handleReplace(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0]
    if (!file || !draft) {
      return
    }
    try {
      setError('')
      setDraft(await onReplace(draft, file))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '照片替换失败')
    } finally {
      event.target.value = ''
    }
  }

  if (!draft) {
    return null
  }

  const placement = findBookPlacement(draft.id, placements, shelves)
  const targetShelf = shelves.find((shelf) => shelf.id === targetShelfId)

  return (
    <Modal
      open={open}
      title="照片书籍"
      subtitle="这些参数会直接用于 3D 书脊和封面"
      onClose={onClose}
      wide
      footer={
        <>
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => {
              if (window.confirm(`确定删除《${bookName(draft)}》吗？此操作不可恢复。`)) {
                onDelete(draft.id)
              }
            }}
          >
            删除
          </button>
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className={primaryButtonClass}
            disabled={!draft.name?.trim()}
            onClick={() =>
              onSave({
                ...draft,
                title: draft.name?.trim() || draft.title,
                name: draft.name?.trim(),
                updatedAt: new Date().toISOString(),
              })
            }
          >
            保存
          </button>
        </>
      }
    >
      <div className="grid gap-8 md:grid-cols-[200px_1fr]">
        <div>
          <CoverImage
            assetId={bookThumbnail(draft)}
            title={bookName(draft)}
            className="aspect-[3/4] w-full"
          />
          <label className={`${labelClass} mt-3 block`} htmlFor="photo-replace">
            替换照片
          </label>
          <input
            id="photo-replace"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="mt-2 block w-full text-xs text-ink-muted file:mr-2 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-ink"
            onChange={handleReplace}
          />
          <p className="mt-2 text-xs leading-5 text-ink-muted">原图与缩略图会一起替换。</p>
        </div>

        <div className="space-y-5">
          <div>
            <label className={labelClass} htmlFor="photo-name">
              照片名称
            </label>
            <input
              id="photo-name"
              className={`${inputClass} mt-2`}
              value={draft.name ?? draft.title}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="photo-description">
              描述
            </label>
            <textarea
              id="photo-description"
              className={`${inputClass} mt-2 min-h-20 resize-y`}
              value={bookDescription(draft)}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="photo-category">
              分类
            </label>
            <select
              id="photo-category"
              className={`${inputClass} mt-2`}
              value={draft.categoryId ?? ''}
              onChange={(event) => setDraft({ ...draft, categoryId: event.target.value || null })}
            >
              <option value="">未分类</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={labelClass}>书架位置</span>
            {placement ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <p className="text-sm text-ink">
                  已摆放在「{placement.shelfName} · {placement.levelName}」
                </p>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  onClick={() => onUnplace(draft.id)}
                >
                  从书架取下
                </button>
              </div>
            ) : shelves.length > 0 ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select
                  aria-label="选择书架"
                  className={`${inputClass} max-w-40`}
                  value={targetShelfId}
                  onChange={(event) => {
                    setTargetShelfId(event.target.value)
                    setTargetLevelId('')
                  }}
                >
                  <option value="">选择书架</option>
                  {shelves.map((shelf) => (
                    <option key={shelf.id} value={shelf.id}>
                      {shelf.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="选择隔层"
                  className={`${inputClass} max-w-40`}
                  value={targetLevelId}
                  onChange={(event) => setTargetLevelId(event.target.value)}
                  disabled={!targetShelf}
                >
                  <option value="">选择隔层</option>
                  {(targetShelf?.levels ?? []).map((level) => (
                    <option key={level.id} value={level.id}>
                      {level.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className={secondaryButtonClass}
                  disabled={!targetShelfId || !targetLevelId}
                  onClick={() => {
                    onPlace(draft.id, targetShelfId, targetLevelId)
                    setTargetShelfId('')
                    setTargetLevelId('')
                  }}
                >
                  摆放到书架
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-muted">
                还没有书架，到 3D 书房创建后再摆放。
              </p>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="photo-spine-text">
                书脊文字
              </label>
              <input
                id="photo-spine-text"
                className={`${inputClass} mt-2`}
                value={draft.spineText ?? ''}
                onChange={(event) => setDraft({ ...draft, spineText: event.target.value })}
              />
            </div>
            <label className="block">
              <span className={labelClass}>书脊颜色</span>
              <input
                type="color"
                className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
                value={bookSpineColor(draft)}
                onChange={(event) => setDraft({ ...draft, spineColor: event.target.value })}
              />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="photo-thickness">
                厚度 · {bookThickness(draft).toFixed(2)}
              </label>
              <input
                id="photo-thickness"
                type="range"
                min={0.08}
                max={0.32}
                step={0.01}
                className="mt-3 w-full accent-[#596a58]"
                value={bookThickness(draft)}
                onChange={(event) =>
                  setDraft({ ...draft, thickness: Number(event.target.value) })
                }
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="photo-tilt">
                倾斜 · {Math.round((bookTilt(draft) * 180) / Math.PI)}°
              </label>
              <input
                id="photo-tilt"
                type="range"
                min={-0.14}
                max={0.14}
                step={0.01}
                className="mt-3 w-full accent-[#596a58]"
                value={bookTilt(draft)}
                onChange={(event) => setDraft({ ...draft, tilt: Number(event.target.value) })}
              />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="photo-tags">
              标签
            </label>
            <input
              id="photo-tags"
              className={`${inputClass} mt-2`}
              value={draft.tags.join('、')}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  tags: event.target.value
                    .split(/[、,，]/)
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                })
              }
            />
          </div>
          <p className="text-xs text-ink-muted">
            上传于 {new Date(draft.uploadedAt ?? draft.createdAt).toLocaleString('zh-CN')}
          </p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      </div>
    </Modal>
  )
}
