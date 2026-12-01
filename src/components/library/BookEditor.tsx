import { useEffect, useState, type ChangeEvent } from 'react'
import { createBook, createReadingRecord } from '../../domain/factories'
import type { Book, Category, ReadingStatus } from '../../domain/types'
import { saveAssetFile } from '../../storage/assets'
import { useLibraryStore } from '../../store/libraryStore'
import { Modal } from '../Modal'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../uiClasses'
import { CoverImage } from './CoverImage'

interface BookEditorProps {
  open: boolean
  book: Book | null
  categories: Category[]
  onClose: () => void
  onSave: (book: Book) => void
  onDelete: (id: string) => void
}

const statuses: Array<{ value: ReadingStatus; label: string }> = [
  { value: 'unread', label: '未读' },
  { value: 'reading', label: '在读' },
  { value: 'finished', label: '已读' },
  { value: 'paused', label: '暂停' },
]

export function BookEditor({
  open,
  book,
  categories,
  onClose,
  onSave,
  onDelete,
}: BookEditorProps) {
  const addAsset = useLibraryStore((state) => state.addAsset)
  const [draft, setDraft] = useState<Book>(() => createBook({ title: '' }))
  const [tagsText, setTagsText] = useState('')
  const [recordProgress, setRecordProgress] = useState(0)
  const [recordNote, setRecordNote] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) {
      return
    }
    setDraft(book ? { ...book, records: [...book.records] } : createBook({ title: '' }))
    setTagsText(book?.tags.join('、') ?? '')
    setRecordProgress(book?.progress ?? 0)
    setRecordNote('')
    setError('')
  }, [book, open])

  async function handleCoverChange(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }
    try {
      setError('')
      const asset = await saveAssetFile(file, 'cover')
      addAsset(asset)
      setDraft((current) => ({ ...current, coverAssetId: asset.id }))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : '封面上传失败')
    } finally {
      event.target.value = ''
    }
  }

  function handleSave(): void {
    const title = draft.title.trim()
    if (!title) {
      setError('请填写书名')
      return
    }
    onSave({
      ...draft,
      title,
      tags: tagsText
        .split(/[、,，]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      updatedAt: new Date().toISOString(),
    })
  }

  function handleAddRecord(): void {
    const record = createReadingRecord({ progress: recordProgress, note: recordNote.trim() })
    setDraft((current) => ({
      ...current,
      progress: recordProgress,
      records: [...current.records, record],
    }))
    setRecordNote('')
  }

  return (
    <Modal
      open={open}
      title={book ? '书籍详情' : '新增藏书'}
      subtitle={book ? '修改内容后保存，阅读记录会一同保留' : '填写基本信息，之后可以随时补充'}
      onClose={onClose}
      wide
      footer={
        <>
          {book ? (
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                if (window.confirm(`确定删除《${book.title}》吗？此操作不可恢复。`)) {
                  onDelete(book.id)
                }
              }}
            >
              删除
            </button>
          ) : null}
          <button type="button" className={secondaryButtonClass} onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className={primaryButtonClass}
            onClick={handleSave}
            disabled={!draft.title.trim()}
          >
            保存
          </button>
        </>
      }
    >
      <div className="grid gap-8 md:grid-cols-[180px_1fr]">
        <div>
          <CoverImage assetId={draft.coverAssetId} title={draft.title} className="aspect-[3/4] w-full" />
          <label className={`${labelClass} mt-3 block`} htmlFor="book-cover">
            封面图片
          </label>
          <input
            id="book-cover"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={handleCoverChange}
            className="mt-2 block w-full text-xs text-ink-muted file:mr-2 file:rounded-lg file:border-0 file:bg-accent-soft file:px-3 file:py-2 file:text-ink"
          />
          <p className="mt-2 text-xs leading-5 text-ink-muted">支持 PNG、JPG、WEBP、SVG，最大 8MB。</p>
        </div>

        <div className="space-y-5">
          <div>
            <label className={labelClass} htmlFor="book-title">
              书名
            </label>
            <input
              id="book-title"
              className={`${inputClass} mt-2`}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="book-author">
                作者
              </label>
              <input
                id="book-author"
                className={`${inputClass} mt-2`}
                value={draft.author ?? ''}
                onChange={(event) => setDraft({ ...draft, author: event.target.value })}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="book-isbn">
                ISBN
              </label>
              <input
                id="book-isbn"
                className={`${inputClass} mt-2`}
                value={draft.isbn ?? ''}
                onChange={(event) => setDraft({ ...draft, isbn: event.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="book-category">
                分类
              </label>
              <select
                id="book-category"
                className={`${inputClass} mt-2`}
                value={draft.categoryId ?? ''}
                onChange={(event) =>
                  setDraft({ ...draft, categoryId: event.target.value || null })
                }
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
              <label className={labelClass} htmlFor="book-status">
                阅读状态
              </label>
              <select
                id="book-status"
                className={`${inputClass} mt-2`}
                value={draft.status}
                onChange={(event) =>
                  setDraft({ ...draft, status: event.target.value as ReadingStatus })
                }
              >
                {statuses.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="book-progress">
                阅读进度 · {draft.progress}%
              </label>
              <input
                id="book-progress"
                type="range"
                min={0}
                max={100}
                className="mt-3 w-full accent-[#596a58]"
                value={draft.progress}
                onChange={(event) =>
                  setDraft({ ...draft, progress: Number(event.target.value) })
                }
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="book-rating">
                评分
              </label>
              <select
                id="book-rating"
                className={`${inputClass} mt-2`}
                value={draft.rating}
                onChange={(event) => setDraft({ ...draft, rating: Number(event.target.value) })}
              >
                {[0, 1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value === 0 ? '未评分' : `${value} / 5`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className={labelClass} htmlFor="book-tags">
              标签
            </label>
            <input
              id="book-tags"
              className={`${inputClass} mt-2`}
              value={tagsText}
              placeholder="用顿号或逗号分隔"
              onChange={(event) => setTagsText(event.target.value)}
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="book-note">
              笔记
            </label>
            <textarea
              id="book-note"
              className={`${inputClass} mt-2 min-h-24 resize-y`}
              value={draft.note}
              onChange={(event) => setDraft({ ...draft, note: event.target.value })}
            />
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={draft.featured}
              onChange={(event) => setDraft({ ...draft, featured: event.target.checked })}
              className="h-4 w-4 accent-[#596a58]"
            />
            设为精选书籍
          </label>

          <div className="rounded-xl border border-line bg-surface-raised p-4">
            <p className="note-label">READING RECORDS</p>
            {draft.records.length > 0 ? (
              <div className="mt-3 space-y-2">
                {[...draft.records].reverse().map((record) => (
                  <div key={record.id} className="flex gap-3 text-sm">
                    <span className="shrink-0 text-xs text-ink-muted">
                      {new Date(record.date).toLocaleDateString('zh-CN')}
                    </span>
                    <span className="shrink-0 text-xs text-accent">{record.progress}%</span>
                    <span className="min-w-0 text-ink-muted">{record.note || '无备注'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-ink-muted">还没有阅读记录。</p>
            )}
            <div className="mt-4 grid gap-3 sm:grid-cols-[100px_1fr_auto]">
              <input
                type="number"
                min={0}
                max={100}
                aria-label="记录进度"
                className={inputClass}
                value={recordProgress}
                onChange={(event) => setRecordProgress(Number(event.target.value))}
              />
              <input
                aria-label="记录备注"
                className={inputClass}
                placeholder="本次阅读备注"
                value={recordNote}
                onChange={(event) => setRecordNote(event.target.value)}
              />
              <button type="button" className={secondaryButtonClass} onClick={handleAddRecord}>
                添加记录
              </button>
            </div>
          </div>

          {error ? <p className="text-sm text-red-700">{error}</p> : null}
        </div>
      </div>
    </Modal>
  )
}
