import { useEffect, useState } from 'react'
import { createCategory } from '../../domain/factories'
import type { Category } from '../../domain/types'
import { Modal } from '../Modal'
import {
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../uiClasses'

interface CategoryEditorProps {
  open: boolean
  category: Category | null
  onClose: () => void
  onSave: (category: Category) => void
  onDelete: (id: string) => void
}

const iconOptions = ['bookmark', 'layers', 'sparkles', 'leaf', 'box', 'heart']

export function CategoryEditor({
  open,
  category,
  onClose,
  onSave,
  onDelete,
}: CategoryEditorProps) {
  const [draft, setDraft] = useState<Category>(() => createCategory({ name: '' }))

  useEffect(() => {
    if (open) {
      setDraft(category ? { ...category } : createCategory({ name: '' }))
    }
  }, [category, open])

  return (
    <Modal
      open={open}
      title={category ? '编辑分类' : '新增分类'}
      subtitle="分类的标题、描述、颜色与图标都会显示在书架上"
      onClose={onClose}
      footer={
        <>
          {category ? (
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => {
                if (window.confirm(`确定删除分类「${category.name}」吗？书籍会变为未分类。`)) {
                  onDelete(category.id)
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
            disabled={!draft.name.trim()}
            onClick={() => onSave({ ...draft, name: draft.name.trim() })}
          >
            保存
          </button>
        </>
      }
    >
      <div className="space-y-5">
        <div>
          <label className={labelClass} htmlFor="category-name">
            标题
          </label>
          <input
            id="category-name"
            className={`${inputClass} mt-2`}
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="category-description">
            描述
          </label>
          <textarea
            id="category-description"
            className={`${inputClass} mt-2 min-h-20 resize-y`}
            value={draft.description}
            onChange={(event) => setDraft({ ...draft, description: event.target.value })}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelClass} htmlFor="category-color">
              颜色
            </label>
            <input
              id="category-color"
              type="color"
              className="mt-2 h-10 w-full rounded-xl border border-line bg-surface p-1"
              value={draft.color}
              onChange={(event) => setDraft({ ...draft, color: event.target.value })}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="category-icon">
              图标
            </label>
            <select
              id="category-icon"
              className={`${inputClass} mt-2`}
              value={draft.icon}
              onChange={(event) => setDraft({ ...draft, icon: event.target.value })}
            >
              {iconOptions.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="category-order">
              排序
            </label>
            <input
              id="category-order"
              type="number"
              className={`${inputClass} mt-2`}
              value={draft.order}
              onChange={(event) => setDraft({ ...draft, order: Number(event.target.value) })}
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
