import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import type { Room } from '../domain/types'
import { useLibraryStore } from '../store/libraryStore'
import { RoomPage } from './RoomPage'

vi.mock('../components/room/RoomScene', () => ({
  RoomScene: ({ room }: { room: Room }) => <div data-testid="room-scene">{room.name}</div>,
}))

describe('RoomPage', () => {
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

  it('creates a default room and adds shelves and objects', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <RoomPage />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByTestId('room-scene')).toHaveTextContent('我的书房')
    })
    expect(useLibraryStore.getState().shelves).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: '添加书架' }))
    expect(useLibraryStore.getState().shelves).toHaveLength(2)

    fireEvent.click(screen.getByRole('button', { name: '摆件' }))
    expect(useLibraryStore.getState().sceneObjects).toHaveLength(1)
    expect(useLibraryStore.getState().sceneObjects[0].kind).toBe('decor')
  })
})
