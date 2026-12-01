import { TransformControls } from '@react-three/drei'
import { useCallback, useState, type ReactNode } from 'react'
import type * as THREE from 'three'
import type { Transform } from '../../domain/types'
import type { TransformMode } from './selection'

interface TransformableGroupProps {
  position: Transform
  rotation: Transform
  scale: Transform
  mode: TransformMode
  onTransform: (position: Transform, rotation: Transform, scale: Transform) => void
  onDraggingChange: (dragging: boolean) => void
  onDragEnd?: () => void
  children: ReactNode
}

export function TransformableGroup({
  position,
  rotation,
  scale,
  mode,
  onTransform,
  onDraggingChange,
  onDragEnd,
  children,
}: TransformableGroupProps) {
  const [object, setObject] = useState<THREE.Group | null>(null)
  const setGroup = useCallback((node: THREE.Group | null) => setObject(node), [])

  function handleObjectChange(): void {
    if (!object) {
      return
    }
    onTransform(
      { x: object.position.x, y: object.position.y, z: object.position.z },
      { x: object.rotation.x, y: object.rotation.y, z: object.rotation.z },
      { x: object.scale.x, y: object.scale.y, z: object.scale.z },
    )
  }

  return (
    <>
      <group
        ref={setGroup}
        position={[position.x, position.y, position.z]}
        rotation={[rotation.x, rotation.y, rotation.z]}
        scale={[scale.x, scale.y, scale.z]}
      >
        {children}
      </group>
      {object ? (
        <TransformControls
          object={object}
          mode={mode}
          size={0.75}
          onMouseDown={() => onDraggingChange(true)}
          onMouseUp={() => {
            onDraggingChange(false)
            onDragEnd?.()
          }}
          onObjectChange={handleObjectChange}
        />
      ) : null}
    </>
  )
}
