import { useMemo } from 'react'
import type { ThreeEvent } from '@react-three/fiber'
import { BOOK_HEIGHT, COVER_WIDTH } from '../../domain/arrangement'
import {
  bookSpineColor,
  bookThumbnail,
  bookThickness,
} from '../../domain/photoMigration'
import type { Book } from '../../domain/types'
import { getSpineTexture, useBookTexture } from './textures'

const MIN_THICKNESS = 0.05
const MAX_THICKNESS = 0.4

interface PhotoBookMeshProps {
  book: Book
  selected: boolean
  onSelect: (event: ThreeEvent<MouseEvent>) => void
}

/**
 * 立体照片书籍：
 * - 厚度是真实几何体（x 轴），不是平面卡片。
 * - 书脊朝向观众（+z），默认状态只看到书脊。
 * - 左右两侧是封面纹理，侧面能看到一小部分封面。
 * - 不渲染书名、描述等任何文字信息。
 */
export function PhotoBookMesh({ book, selected, onSelect }: PhotoBookMeshProps) {
  const thickness = Math.min(MAX_THICKNESS, Math.max(MIN_THICKNESS, bookThickness(book)))
  const spineColor = bookSpineColor(book)
  const spineTexture = useMemo(
    () => getSpineTexture(book.spineText ?? '', spineColor),
    [book.spineText, spineColor],
  )
  const coverTexture = useBookTexture(bookThumbnail(book))

  const emissive = selected ? '#d9e3d5' : '#000000'
  const emissiveIntensity = selected ? 0.24 : 0
  const pagePaper = '#efe9dc'

  return (
    <mesh
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation()
        onSelect(event)
      }}
    >
      <boxGeometry args={[thickness, BOOK_HEIGHT, COVER_WIDTH]} />
      {/* +x 封面 */}
      <meshStandardMaterial
        attach="material-0"
        map={coverTexture ?? undefined}
        color={coverTexture ? '#ffffff' : spineColor}
        roughness={0.58}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* -x 背面 */}
      <meshStandardMaterial
        attach="material-1"
        map={coverTexture ?? undefined}
        color={coverTexture ? '#c9c4b8' : spineColor}
        roughness={0.62}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* +y / -y 页边 */}
      <meshStandardMaterial
        attach="material-2"
        color={pagePaper}
        roughness={0.92}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      <meshStandardMaterial
        attach="material-3"
        color={pagePaper}
        roughness={0.92}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* +z 书脊（朝向观众） */}
      <meshStandardMaterial
        attach="material-4"
        map={spineTexture ?? undefined}
        color={spineTexture ? '#ffffff' : spineColor}
        roughness={0.66}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
      {/* -z 前口（书页） */}
      <meshStandardMaterial
        attach="material-5"
        color={pagePaper}
        roughness={0.9}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  )
}
