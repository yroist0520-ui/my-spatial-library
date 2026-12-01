import { Html, RoundedBox } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import {
  BOARD_THICKNESS,
  SHELF_DEPTH,
  SHELF_WIDTH,
  jitterFor,
  restingY,
} from '../../domain/arrangement'
import { bookTilt } from '../../domain/photoMigration'
import type { Book, Placement, Shelf, ShelfLevel } from '../../domain/types'
import { useLibraryStore } from '../../store/libraryStore'
import { useBookTexture } from './textures'
import { PhotoBookMesh } from './PhotoBookMesh'
import { PreviewBookGroup } from './PreviewBookGroup'
import { TransformableGroup } from './TransformableGroup'
import type { RoomSelection, TransformMode } from './selection'

interface ShelfMeshProps {
  shelf: Shelf
  books: Book[]
  placements: Placement[]
  selection: RoomSelection | null
  onSelect: (selection: RoomSelection) => void
  transformMode: TransformMode
  onDraggingChange: (dragging: boolean) => void
  previewPlacementId: string | null
  previewOpen: boolean
  onPreviewBook: (placementId: string) => void
  onPreviewClose: () => void
  onPreviewExited: () => void
}

const TILT_JITTER = 2.2
const Z_JITTER = 0.018
const X_JITTER = 0.006

/** 隔层背景图：贴在隔层背板上 */
function LevelBackdrop({ level, top }: { level: ShelfLevel; top: number }) {
  const texture = useBookTexture(level.backgroundAssetId ?? null)
  const bottom = level.height + BOARD_THICKNESS / 2
  const segmentHeight = Math.max(0.1, top - bottom)
  if (!texture) {
    return null
  }
  return (
    <mesh position={[0, bottom + segmentHeight / 2, -SHELF_DEPTH / 2 + 0.021]}>
      <planeGeometry args={[SHELF_WIDTH - 0.08, segmentHeight - 0.05]} />
      <meshStandardMaterial map={texture} roughness={0.85} />
    </mesh>
  )
}

export function ShelfMesh({
  shelf,
  books,
  placements,
  selection,
  onSelect,
  transformMode,
  onDraggingChange,
  previewPlacementId,
  previewOpen,
  onPreviewBook,
  onPreviewClose,
  onPreviewExited,
}: ShelfMeshProps) {
  const updateShelf = useLibraryStore((state) => state.updateShelf)
  const updatePlacement = useLibraryStore((state) => state.updatePlacement)
  const settlePlacement = useLibraryStore((state) => state.settlePlacement)

  const shelfSelected =
    selection?.kind === 'shelf' &&
    selection.id === shelf.id &&
    selection.levelId === undefined
  const maxHeight = Math.max(0.8, ...shelf.levels.map((level) => level.height))
  const sortedLevels = [...shelf.levels].sort((a, b) => a.height - b.height)

  function selectShelf(event: ThreeEvent<MouseEvent>): void {
    event.stopPropagation()
    onSelect({ kind: 'shelf', id: shelf.id })
  }

  function selectLevel(event: ThreeEvent<MouseEvent>, levelId: string): void {
    event.stopPropagation()
    onSelect({ kind: 'shelf', id: shelf.id, levelId })
  }

  function handleShelfTransform(
    position: Shelf['position'],
    rotation: Shelf['rotation'],
    scale: Shelf['scale'],
  ): void {
    updateShelf(shelf.id, { position, rotation, scale })
  }

  const content = (
    <group>
      <RoundedBox
        args={[BOARD_THICKNESS, maxHeight + 0.3, SHELF_DEPTH]}
        radius={0.015}
        smoothness={2}
        position={[-SHELF_WIDTH / 2, (maxHeight + 0.3) / 2, 0]}
        castShadow
        receiveShadow
        onClick={selectShelf}
      >
        <meshStandardMaterial
          color={shelf.color}
          roughness={0.72}
          emissive={shelfSelected ? '#cfd8cb' : '#000000'}
          emissiveIntensity={shelfSelected ? 0.18 : 0}
        />
      </RoundedBox>
      <RoundedBox
        args={[BOARD_THICKNESS, maxHeight + 0.3, SHELF_DEPTH]}
        radius={0.015}
        smoothness={2}
        position={[SHELF_WIDTH / 2, (maxHeight + 0.3) / 2, 0]}
        castShadow
        receiveShadow
        onClick={selectShelf}
      >
        <meshStandardMaterial color={shelf.color} roughness={0.72} />
      </RoundedBox>
      <RoundedBox
        args={[SHELF_WIDTH, maxHeight + 0.3, 0.03]}
        radius={0.01}
        smoothness={2}
        position={[0, (maxHeight + 0.3) / 2, -SHELF_DEPTH / 2]}
        castShadow
        receiveShadow
        onClick={selectShelf}
      >
        <meshStandardMaterial color={shelf.color} roughness={0.78} />
      </RoundedBox>

      {sortedLevels.map((level, levelIndex) => {
        const levelSelected =
          selection?.kind === 'shelf' && selection.id === shelf.id && selection.levelId === level.id
        const nextLevel = sortedLevels[levelIndex + 1]
        const levelTop = nextLevel ? nextLevel.height - BOARD_THICKNESS / 2 : maxHeight + 0.15
        const levelPlacements = placements
          .filter((placement) => placement.levelId === level.id)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
        return (
          <group key={level.id}>
            <LevelBackdrop level={level} top={levelTop} />
            <RoundedBox
              args={[SHELF_WIDTH, BOARD_THICKNESS, SHELF_DEPTH]}
              radius={0.012}
              smoothness={2}
              position={[0, level.height, 0]}
              castShadow
              receiveShadow
              onClick={(event) => selectLevel(event, level.id)}
            >
              <meshStandardMaterial
                color={levelSelected ? '#b9c8b4' : level.color ?? shelf.color}
                roughness={0.7}
              />
            </RoundedBox>

            {levelPlacements.map((placement) => {
              const book = books.find((item) => item.id === placement.bookId)
              if (!book) {
                return null
              }
              const placementSelected =
                selection?.kind === 'placement' && selection.id === placement.id
              const x =
                placement.position.x + jitterFor(`${placement.id}:x`, X_JITTER)
              const tiltDeg = bookTilt(book) + jitterFor(`${placement.id}:tilt`, TILT_JITTER)
              const tiltRad = (tiltDeg * Math.PI) / 180
              const z = placement.position.z + jitterFor(`${placement.id}:z`, Z_JITTER)
              const restY = placement.position.y || restingY(level)

              if (placement.id === previewPlacementId) {
                return (
                  <PreviewBookGroup
                    key={placement.id}
                    book={book}
                    placement={placement}
                    restPosition={{ x, y: restY, z }}
                    restRotation={{
                      x: placement.rotation.x,
                      y: placement.rotation.y,
                      z: placement.rotation.z + tiltRad,
                    }}
                    open={previewOpen}
                    onSelect={(event) => {
                      event.stopPropagation()
                      if (previewOpen) {
                        onPreviewClose()
                      } else {
                        onSelect({ kind: 'placement', id: placement.id })
                        onPreviewBook(placement.id)
                      }
                    }}
                    onExited={onPreviewExited}
                  />
                )
              }

              const base = (
                <group rotation={[0, 0, tiltRad]}>
                  <PhotoBookMesh
                    book={book}
                    selected={placementSelected}
                    onSelect={(event) => {
                      event.stopPropagation()
                      if (previewOpen) {
                        onPreviewClose()
                        return
                      }
                      onSelect({ kind: 'placement', id: placement.id })
                      onPreviewBook(placement.id)
                    }}
                  />
                  {placementSelected ? (
                    <Html center distanceFactor={7} position={[0, 0.28, 0.1]}>
                      <div className="whitespace-nowrap rounded-lg border border-line bg-surface px-2 py-1 text-[11px] text-ink shadow-none">
                        {book.name ?? book.title}
                      </div>
                    </Html>
                  ) : null}
                </group>
              )

              if (placementSelected) {
                return (
                  <TransformableGroup
                    key={placement.id}
                    position={{ x, y: restY, z }}
                    rotation={placement.rotation}
                    scale={placement.scale}
                    mode={transformMode}
                    onDraggingChange={onDraggingChange}
                    onTransform={(position, rotation, scale) =>
                      updatePlacement(placement.id, { position, rotation, scale })
                    }
                    onDragEnd={() => settlePlacement(placement.id)}
                  >
                    {base}
                  </TransformableGroup>
                )
              }

              return (
                <group
                  key={placement.id}
                  position={[x, restY, z]}
                  rotation={[placement.rotation.x, placement.rotation.y, placement.rotation.z]}
                  scale={[placement.scale.x, placement.scale.y, placement.scale.z]}
                >
                  {base}
                </group>
              )
            })}
          </group>
        )
      })}
    </group>
  )

  if (shelfSelected) {
    return (
      <TransformableGroup
        position={shelf.position}
        rotation={shelf.rotation}
        scale={shelf.scale}
        mode={transformMode}
        onDraggingChange={onDraggingChange}
        onTransform={handleShelfTransform}
      >
        {content}
      </TransformableGroup>
    )
  }

  return (
    <group
      position={[shelf.position.x, shelf.position.y, shelf.position.z]}
      rotation={[shelf.rotation.x, shelf.rotation.y, shelf.rotation.z]}
      scale={[shelf.scale.x, shelf.scale.y, shelf.scale.z]}
    >
      {content}
    </group>
  )
}
