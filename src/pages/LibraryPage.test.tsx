import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { createBook } from '../domain/factories'
import { useLibraryStore } from '../store/libraryStore'
import { LibraryPage } from './LibraryPage'

function renderPage() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <LibraryPage />
    </MemoryRouter>,
  )
}

describe('LibraryPage', () => {
  beforeEach(() => {
    useLibraryStore.setState({
      books: [],
      categories: [],
      rooms: [],
      shelves: [],
      sceneObjects: [],
      placements: [],
      assets: [],
      versions: [],
      studioBackgroundAssetId: null,
      tombstones: [],
    })
  })

  it('filters photos by keyword', () => {
    useLibraryStore.setState({
      books: [
        createBook({ title: '设计心理学', name: '设计心理学', description: '设计笔记' }),
        createBook({ title: '人类简史', name: '人类简史', description: '历史' }),
      ],
    })

    renderPage()

    expect(screen.getByText('设计心理学')).toBeInTheDocument()
    expect(screen.getByText('人类简史')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('搜索照片'), { target: { value: '设计' } })

    expect(screen.getByText('设计心理学')).toBeInTheDocument()
    expect(screen.queryByText('人类简史')).not.toBeInTheDocument()
  })

  it('edits a photo through the editor', () => {
    const book = createBook({ title: '海边日落', name: '海边日落', description: '傍晚的海' })
    useLibraryStore.setState({ books: [book] })

    renderPage()

    fireEvent.click(screen.getByRole('button', { name: /海边日落/ }))
    fireEvent.change(screen.getByLabelText('照片名称'), { target: { value: '海边黄昏' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(useLibraryStore.getState().books[0].name).toBe('海边黄昏')
  })
})
