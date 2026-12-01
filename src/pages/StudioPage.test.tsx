import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useLibraryStore } from '../store/libraryStore'
import { StudioPage } from './StudioPage'

vi.mock('../components/studio/StudioCanvas', () => ({
  StudioCanvas: () => <div data-testid="studio-canvas" />,
}))

vi.mock('../components/studio/AssetLibrary', () => ({
  AssetLibrary: () => <div data-testid="asset-library" />,
}))

describe('StudioPage', () => {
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

  it('adds an object and supports undo and redo', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <StudioPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('studio-canvas')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: '摆件' }))
    expect(useLibraryStore.getState().sceneObjects).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: '撤销' }))
    expect(useLibraryStore.getState().sceneObjects).toHaveLength(0)

    fireEvent.click(screen.getByRole('button', { name: '恢复' }))
    expect(useLibraryStore.getState().sceneObjects).toHaveLength(1)
  })

  it('saves a manual version', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <StudioPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('studio-canvas')).toBeInTheDocument()
    })

    fireEvent.change(screen.getByLabelText('版本名称'), { target: { value: '周末布置' } })
    fireEvent.click(screen.getByRole('button', { name: '保存' }))

    expect(useLibraryStore.getState().versions).toHaveLength(1)
    expect(useLibraryStore.getState().versions[0].label).toBe('周末布置')
  })
})
