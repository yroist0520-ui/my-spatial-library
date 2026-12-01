import { useCallback, useRef, useState } from 'react'
import type { Asset, Book } from '../domain/types'
import { savePhotoFile } from '../storage/photos'

interface UsePhotoUploadOptions {
  categoryId?: string | null
  onAsset: (asset: Asset) => void
  onBook: (book: Book) => void
  onComplete?: () => void
}

/** 统一处理照片批量上传：拖拽、进度与错误反馈 */
export function usePhotoUpload({ categoryId, onAsset, onBook, onComplete }: UsePhotoUploadOptions) {
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const uploadFiles = useCallback(
    async (files: File[]): Promise<void> => {
      if (files.length === 0) return
      setUploading(true)
      setError('')
      setProgress({ done: 0, total: files.length })
      for (const file of files) {
        try {
          const saved = await savePhotoFile(file, categoryId ?? null)
          saved.assets.forEach(onAsset)
          onBook(saved.book)
          setProgress((current) => ({ ...current, done: current.done + 1 }))
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : '照片上传失败')
        }
      }
      setUploading(false)
      onComplete?.()
    },
    [categoryId, onAsset, onBook, onComplete],
  )

  const openPicker = useCallback(() => inputRef.current?.click(), [])

  const dropHandlers = {
    onDragOver: (event: React.DragEvent): void => {
      event.preventDefault()
      setDragging(true)
    },
    onDragLeave: (event: React.DragEvent): void => {
      event.preventDefault()
      setDragging(false)
    },
    onDrop: (event: React.DragEvent): void => {
      event.preventDefault()
      setDragging(false)
      const files = Array.from(event.dataTransfer.files).filter((file) =>
        ['image/jpeg', 'image/png', 'image/webp'].includes(file.type),
      )
      if (files.length > 0) void uploadFiles(files)
    },
  }

  const input = (
    <input
      ref={inputRef}
      type="file"
      multiple
      accept="image/jpeg,image/png,image/webp"
      className="hidden"
      onChange={(event) => {
        void uploadFiles(Array.from(event.target.files ?? []))
        event.target.value = ''
      }}
    />
  )

  return {
    uploading,
    progress,
    error,
    dragging,
    uploadFiles,
    openPicker,
    dropHandlers,
    input,
    setError,
  }
}
