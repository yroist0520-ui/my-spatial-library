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
          <p className="text-xs text-ink-muted">
            上传于 {new Date(draft.uploadedAt ?? draft.createdAt).toLocaleString('zh-CN')}
          </p>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      </div>
    </Modal>
  )
}
