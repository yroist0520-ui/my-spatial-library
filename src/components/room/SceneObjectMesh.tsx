import { Html, RoundedBox } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import type { SceneObject } from '../../domain/types'
import { useLibraryStore } from '../../store/libraryStore'
import { TransformableGroup } from './TransformableGroup'
import { useBookTexture } from './textures'
import type { RoomSelection, TransformMode } from './selection'

interface SceneObjectMeshProps {
  object: SceneObject
  selection: RoomSelection | null
  onSelect: (selection: RoomSelection) => void
  transformMode: TransformMode
  onDraggingChange: (dragging: boolean) => void
}

export function SceneObjectMesh({
  object,
  selection,
  onSelect,
  transformMode,
  onDraggingChange,
}: SceneObjectMeshProps) {
  const updateSceneObject = useLibraryStore((state) => state.updateSceneObject)
  const selected = selection?.kind === 'object' && selection.id === object.id
  const stickerTexture = useBookTexture(object.kind === 'sticker' ? object.assetId : null)

  if (!object.visible) {
    return null
  }

  function handleClick(event: ThreeEvent<MouseEvent>): void {
    event.stopPropagation()
    onSelect({ kind: 'object', id: object.id })
  }

  function renderShape() {
    const material = (
      <meshStandardMaterial
        color={object.color}
        roughness={0.74}
        emissive={selected ? '#d7e0d3' : '#000000'}
        emissiveIntensity={selected ? 0.16 : 0}
      />
    )

    if (object.kind === 'plant') {
      return (
        <group>
          <mesh castShadow position={[0, 0.22, 0]} onClick={handleClick}>
            <cylinderGeometry args={[0.22, 0.17, 0.44, 20]} />
            {material}
          </mesh>
          <mesh castShadow position={[0, 0.72, 0]} onClick={handleClick}>
            <sphereGeometry args={[0.34, 20, 16]} />
            <meshStandardMaterial color="#6f8a63" roughness={0.9} />
          </mesh>
          <mesh castShadow position={[0.18, 0.95, 0.04]} onClick={handleClick}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <meshStandardMaterial color="#819c72" roughness={0.9} />
          </mesh>
        </group>
      )
    }

    if (object.kind === 'light') {
      return (
        <group>
          <mesh castShadow position={[0, 0.68, 0]} onClick={handleClick}>
            <cylinderGeometry args={[0.035, 0.035, 1.36, 12]} />
            <meshStandardMaterial color="#8b8378" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh castShadow position={[0, 1.38, 0]} onClick={handleClick}>
            <coneGeometry args={[0.34, 0.36, 24, 1, true]} />
            <meshStandardMaterial
              color={object.color}
              roughness={0.65}
              side={THREE.DoubleSide}
            />
          </mesh>
          <pointLight position={[0, 1.24, 0]} intensity={12} distance={5} color="#ffe6bd" />
        </group>
      )
    }

    if (object.kind === 'decor') {
      return (
        <group>
          <mesh castShadow position={[0, 0.28, 0]} onClick={handleClick}>
            <cylinderGeometry args={[0.12, 0.18, 0.56, 20]} />
            {material}
          </mesh>
          <mesh castShadow position={[0, 0.66, 0]} onClick={handleClick}>
            <sphereGeometry args={[0.16, 20, 16]} />
            <meshStandardMaterial color="#d7c9b4" roughness={0.55} />
          </mesh>
        </group>
      )
    }

    if (object.kind === 'sticker') {
      const size = object.size ?? { width: 0.8, height: 0.8 }
      return (
        <mesh position={[0, 0.5, 0]} onClick={handleClick}>
          <planeGeometry args={[size.width, size.height]} />
          {stickerTexture ? (
            <meshStandardMaterial
              map={stickerTexture}
              roughness={0.85}
              transparent
              alphaTest={0.08}
              side={THREE.DoubleSide}
            />
          ) : (
            <meshStandardMaterial color={object.color} roughness={0.9} side={THREE.DoubleSide} />
          )}
        </mesh>
      )
    }

    return (
      <group>
        <RoundedBox
          args={[1.2, 0.08, 0.66]}
          radius={0.02}
          smoothness={2}
          position={[0, 0.72, 0]}
          castShadow
          receiveShadow
          onClick={handleClick}
        >
          {material}
        </RoundedBox>
        {[
          [-0.5, -0.24],
          [0.5, -0.24],
          [-0.5, 0.24],
          [0.5, 0.24],
        ].map(([x, z]) => (
          <mesh key={`${x}-${z}`} castShadow position={[x, 0.36, z]} onClick={handleClick}>
            <boxGeometry args={[0.07, 0.72, 0.07]} />
            <meshStandardMaterial color="#7d6b57" roughness={0.75} />
          </mesh>
        ))}
      </group>
    )
  }

  const content = (
    <group>
      {renderShape()}
      {selected ? (
        <Html center distanceFactor={7} position={[0, 1.7, 0]}>
          <div className="whitespace-nowrap rounded-lg border border-line bg-surface px-2 py-1 text-[11px] text-ink shadow-none">
            {object.name}
          </div>
        </Html>
      ) : null}
    </group>
  )

  if (selected) {
    return (
      <TransformableGroup
        position={object.position}
        rotation={object.rotation}
        scale={object.scale}
        mode={transformMode}
        onDraggingChange={onDraggingChange}
        onTransform={(position, rotation, scale) =>
          updateSceneObject(object.id, { position, rotation, scale })
        }
      >
        {content}
      </TransformableGroup>
    )
  }

  return (
    <group
      position={[object.position.x, object.position.y, object.position.z]}
      rotation={[object.rotation.x, object.rotation.y, object.rotation.z]}
      scale={[object.scale.x, object.scale.y, object.scale.z]}
    >
      {content}
    </group>
  )
}
