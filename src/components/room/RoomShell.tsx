import { ContactShadows } from '@react-three/drei'
import * as THREE from 'three'
import type { Room } from '../../domain/types'

interface RoomShellProps {
  room: Room
}

export function RoomShell({ room }: RoomShellProps) {
  const { width, depth, height, wallColor, floorColor, ceilingColor, lightPreset } = room
  const warm = lightPreset === 'warm'

  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color={floorColor} roughness={0.86} metalness={0.02} />
      </mesh>

      <mesh receiveShadow position={[0, height / 2, -depth / 2]}>
        <boxGeometry args={[width, height, 0.12]} />
        <meshStandardMaterial color={wallColor} roughness={0.95} />
      </mesh>

      <mesh receiveShadow position={[-width / 2, height / 2, 0]}>
        <boxGeometry args={[0.12, height, depth]} />
        <meshStandardMaterial color={wallColor} roughness={0.95} />
      </mesh>

      <mesh position={[0, 0.09, -depth / 2 + 0.08]}>
        <boxGeometry args={[width, 0.18, 0.08]} />
        <meshStandardMaterial color="#b6aa98" roughness={0.8} />
      </mesh>

      <mesh position={[0, height + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial
          color={ceilingColor}
          roughness={1}
          side={THREE.DoubleSide}
        />
      </mesh>

      <ambientLight intensity={warm ? 0.42 : 0.62} color={warm ? '#ffe6c4' : '#ffffff'} />
      <directionalLight
        position={[4.5, 7, 5]}
        intensity={warm ? 1.15 : 1.55}
        color={warm ? '#ffd9a8' : '#fffaf0'}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
      />
      <pointLight
        position={[-2.8, 2.4, -1.2]}
        intensity={warm ? 18 : 8}
        distance={9}
        color={warm ? '#ffbd77' : '#dce8ff'}
      />

      <ContactShadows
        position={[0, 0.015, 0]}
        opacity={0.26}
        scale={Math.max(width, depth)}
        blur={2.6}
        far={4}
        resolution={512}
      />
    </group>
  )
}
