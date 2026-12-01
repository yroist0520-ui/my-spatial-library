import { useEffect, useState, type ChangeEvent } from 'react'
import { bookDescription, bookName, bookThumbnail } from '../../domain/photoMigration'
import type { Book, Category } from '../../domain/types'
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
  onClose: () => void
  onSave: (book: Book) => void
  onDelete: (id: string) => void
  onReplace: (book: Book, file: File) => Promise<Book>
}

/** 低饱和度、自然优雅的书脊预设色（鼠尾草绿 / 雾霾蓝 / 奶油白 / 灰粉 / 陶土橘 / 深棕 / 炭黑 / 暖灰） */
const SPINE_PRESETS = [
  '#9caf88',
  '#7d95b5',
  '#e8e2d4',
  '#d9a7a7',
  '#c96b45',
  '#6b4f3a',
  '#3a3a38',
  '#a8a29a',
] as const

export function PhotoEditor({
  open,
  book,
  categories,
  onClose,
  onSave,
  onDelete,
  onReplace,
}: PhotoEditorProps) {
  const [draft, setDraft] = useState<Book | null>(book)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setDraft(book)
      setError('')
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

  return (
    <Modal
      open={open}
      title="照片信息"
      subtitle="名称、描述与分类会显示在藏品详情中"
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
            <label className={labelClass} htmlFor="photo-note">
              备注
            </label>
            <textarea
              id="photo-note"
              className={`${inputClass} mt-2 min-h-20 resize-y`}
              value={draft.note}
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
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

          {/* 装帧：书脊与书体立体参数 */}
          <div className="rounded-xl border border-line bg-surface-raised/60 p-4">
            <p className="note-label">装帧 · 书脊</p>
            <div className="mt-3 space-y-4">
              <div>
                <label className="text-xs text-ink-muted" htmlFor="photo-spine-text">
                  书脊文字（最多显示 7 字）
                </label>
                <input
                  id="photo-spine-text"
                  className={`${inputClass} mt-1.5`}
                  value={draft.spineText ?? ''}
                  placeholder="默认使用照片名称"
                  maxLength={12}
                  onChange={(event) => setDraft({ ...draft, spineText: event.target.value })}
                />
              </div>
              <div>
                <span className="text-xs text-ink-muted">书脊颜色</span>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {SPINE_PRESETS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      aria-label={`书脊颜色 ${color}`}
                      onClick={() => setDraft({ ...draft, spineColor: color })}
                      className={`h-6 w-6 rounded-full border transition-transform ${
                        (draft.spineColor ?? '#8a9a82') === color
                          ? 'scale-110 border-ink shadow-[0_0_0_2px_rgb(var(--color-surface))] inset-shadow-sm'
                          : 'border-black/10 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                  <label className="ml-1 flex cursor-pointer items-center gap-1.5 text-xs text-ink-muted">
                    自定义
                    <input
                      type="color"
                      aria-label="自定义书脊颜色"
                      value={draft.spineColor ?? '#8a9a82'}
                      className="h-6 w-8 cursor-pointer rounded border border-line bg-transparent p-0"
                      onChange={(event) => setDraft({ ...draft, spineColor: event.target.value })}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="text-xs text-ink-muted" htmlFor="photo-thickness">
                  书籍厚度
                </label>
                <input
                  id="photo-thickness"
                  type="range"
                  min={0.12}
                  max={0.26}
                  step={0.01}
                  value={draft.thickness ?? 0.16}
                  className="mt-2 w-full accent-[rgb(var(--color-accent))]"
                  onChange={(event) => setDraft({ ...draft, thickness: Number(event.target.value) })}
                />
              </div>
              <div>
                <label className="text-xs text-ink-muted" htmlFor="photo-tilt">
                  倾斜角度 {Math.round((draft.tilt ?? 0) * 90)}°
                </label>
                <input
                  id="photo-tilt"
                  type="range"
                  min={-0.1}
                  max={0.1}
                  step={0.005}
                  value={draft.tilt ?? 0}
                  className="mt-2 w-full accent-[rgb(var(--color-accent))]"
                  onChange={(event) => setDraft({ ...draft, tilt: Number(event.target.value) })}
                />
              </div>
              {/* 装帧预览：实时反映书脊颜色与厚度 */}
              <div className="flex justify-center pt-1">
                <div
                  className="relative flex aspect-[3/4] w-24 overflow-hidden rounded-md border border-black/10 bg-surface-raised shadow-[0_10px_24px_-12px_rgba(0,0,0,0.4)]"
                  aria-hidden="true"
                >
                  <div
                    className="w-[22%] shrink-0"
                    style={{
                      backgroundColor: draft.spineColor ?? '#8a9a82',
                      boxShadow:
                        'inset -4px 0 8px rgba(0,0,0,0.28), inset 2px 0 3px rgba(255,255,255,0.12)',
                    }}
                  >
                    <span
                      className="flex h-full items-center justify-center text-[7px] font-medium tracking-widest text-white/80"
                      style={{ writingMode: 'vertical-rl' }}
                    >
                      {(draft.spineText?.trim() || bookName(draft)).slice(0, 7)}
                    </span>
                  </div>
                  <div className="h-full flex-1">
                    <CoverImage
                      assetId={bookThumbnail(draft)}
                      title={bookName(draft)}
                      className="h-full w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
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
