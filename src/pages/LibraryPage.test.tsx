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

    expect(screen.getAllByText('设计心理学').length).toBeGreaterThan(0)
    expect(screen.getAllByText('人类简史').length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText('搜索藏品'), { target: { value: '设计' } })

    expect(screen.getAllByText('设计心理学').length).toBeGreaterThan(0)
    expect(screen.queryByText('人类简史')).not.toBeInTheDocument()
  })

  it('opens a collectible into immersive detail, then edits through the editor', () => {
    const book = createBook({ title: '海边日落', name: '海边日落', description: '傍晚的海' })
    useLibraryStore.setState({ books: [book] })

    renderPage()

    // 点击藏品先进入沉浸详情
    fireEvent.click(screen.getByRole('button', { name: /打开藏品 海边日落/ }))
    expect(screen.getByRole('dialog', { name: /藏品详情/ })).toBeInTheDocument()

    // 详情内点击编辑进入表单
    fireEvent.click(screen.getByRole('button', { name: '编辑藏品' }))
    fireEvent.change(screen.getByLabelText('照片名称'), { target: { value: '海边黄昏' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(useLibraryStore.getState().books[0].name).toBe('海边黄昏')
  })
})
