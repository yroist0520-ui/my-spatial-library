import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import type { Room } from '../../domain/types'
import { useLibraryStore } from '../../store/libraryStore'
import { RoomShell } from './RoomShell'
import { SceneObjectMesh } from './SceneObjectMesh'
import { ShelfMesh } from './ShelfMesh'
import type { RoomSelection, TransformMode } from './selection'

interface RoomSceneProps {
  room: Room
  selection: RoomSelection | null
  onSelect: (selection: RoomSelection) => void
  transformMode: TransformMode
  dragging: boolean
  onDraggingChange: (dragging: boolean) => void
  previewPlacementId: string | null
  previewOpen: boolean
  onPreviewBook: (placementId: string) => void
  onPreviewClose: () => void
  onPreviewExited: () => void
}

export function RoomScene({
  room,
  selection,
  onSelect,
  transformMode,
  dragging,
  onDraggingChange,
  previewPlacementId,
  previewOpen,
  onPreviewBook,
  onPreviewClose,
  onPreviewExited,
}: RoomSceneProps) {
  const books = useLibraryStore((state) => state.books)
  const shelves = useLibraryStore((state) => state.shelves)
  const sceneObjects = useLibraryStore((state) => state.sceneObjects)
  const placements = useLibraryStore((state) => state.placements)

  const roomShelves = shelves.filter((shelf) => shelf.roomId === room.id)
  const roomObjects = sceneObjects.filter((object) => object.roomId === room.id)
  const roomPlacements = placements.filter((placement) => placement.roomId === room.id)

  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [6, 4.2, 7], fov: 45 }}
      gl={{ antialias: true }}
      onPointerMissed={() => onSelect({ kind: 'room' })}
      className="rounded-2xl border border-line"
    >
      <color attach="background" args={['#f7f6f2']} />
      <RoomShell room={room} />

      {roomShelves.map((shelf) => (
        <ShelfMesh
          key={shelf.id}
          shelf={shelf}
          books={books}
          placements={roomPlacements.filter((placement) => placement.shelfId === shelf.id)}
          selection={selection}
          onSelect={onSelect}
          transformMode={transformMode}
          onDraggingChange={onDraggingChange}
          previewPlacementId={previewPlacementId}
          previewOpen={previewOpen}
          onPreviewBook={onPreviewBook}
          onPreviewClose={onPreviewClose}
          onPreviewExited={onPreviewExited}
        />
      ))}

      {roomObjects.map((object) => (
        <SceneObjectMesh
          key={object.id}
          object={object}
          selection={selection}
          onSelect={onSelect}
          transformMode={transformMode}
          onDraggingChange={onDraggingChange}
        />
      ))}

      <OrbitControls
        enabled={!dragging}
        makeDefault
        enablePan
        enableZoom
        minDistance={3}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 1.1, -0.5]}
      />
    </Canvas>
  )
}
