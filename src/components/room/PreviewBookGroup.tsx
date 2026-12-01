import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import type * as THREE from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import type { Book, Placement, Transform } from '../../domain/types'
import { PhotoBookMesh } from './PhotoBookMesh'

interface PreviewBookGroupProps {
  book: Book
  placement: Placement
  /** 书籍在书架上的静止位置（含自然抖动），关闭预览时精确回到这里 */
  restPosition: Transform
  /** 书籍在书架上的静止旋转（含自然倾斜） */
  restRotation: Transform
  open: boolean
  onSelect: (event: ThreeEvent<MouseEvent>) => void
  onExited: () => void
}

const ENTER_DURATION = 0.7
const EXIT_DURATION = 0.6
const PREVIEW_SCALE = 2.1

/**
 * 点击预览的书籍容器：
 * - 打开时用 GSAP 时间线连续完成“向前移动 → 放大 → 旋转到正面”。
 * - 关闭时按原路径恢复位置、旋转与大小，动画结束后才真正卸载。
 * - 预览期间不应用书架的自然抖动，保证恢复目标精确。
 */
export function PreviewBookGroup({
  book,
  placement,
  restPosition,
  restRotation,
  open,
  onSelect,
  onExited,
}: PreviewBookGroupProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const hasEntered = useRef(false)
  const placementRef = useRef(placement)
  const restPositionRef = useRef(restPosition)
  const restRotationRef = useRef(restRotation)
  const onExitedRef = useRef(onExited)

  placementRef.current = placement
  restPositionRef.current = restPosition
  restRotationRef.current = restRotation
  onExitedRef.current = onExited

  useEffect(() => {
    const group = groupRef.current
    if (!group) {
      return
    }

    if (open) {
      hasEntered.current = true
      const rest = restPositionRef.current
      const timeline = gsap.timeline()
      timeline
        .to(
          group.position,
          {
            x: rest.x,
            y: rest.y + 0.12,
            z: rest.z + 0.55,
            duration: ENTER_DURATION,
            ease: 'power3.out',
          },
          0,
        )
        .to(
          group.rotation,
          { x: 0, y: -Math.PI / 2, z: 0, duration: ENTER_DURATION, ease: 'power3.inOut' },
          0.05,
        )
        .to(
          group.scale,
          {
            x: PREVIEW_SCALE,
            y: PREVIEW_SCALE,
            z: PREVIEW_SCALE,
            duration: ENTER_DURATION,
            ease: 'power3.out',
          },
          0.05,
        )
      return () => {
        timeline.kill()
      }
    }

    if (!hasEntered.current) {
      onExitedRef.current()
      return
    }

    const rest = restPositionRef.current
    const restRot = restRotationRef.current
    const scale = placementRef.current.scale
    const timeline = gsap.timeline({ onComplete: () => onExitedRef.current() })
    timeline
      .to(
        group.rotation,
        { x: restRot.x, y: restRot.y, z: restRot.z, duration: EXIT_DURATION, ease: 'power3.inOut' },
        0,
      )
      .to(
        group.scale,
        {
          x: scale.x || 1,
          y: scale.y || 1,
          z: scale.z || 1,
          duration: EXIT_DURATION,
          ease: 'power3.out',
        },
        0,
      )
      .to(
        group.position,
        {
          x: rest.x,
          y: rest.y,
          z: rest.z,
          duration: EXIT_DURATION,
          ease: 'power3.inOut',
        },
        0,
      )
    return () => {
      timeline.kill()
    }
  }, [open])

  return (
    <group
      ref={groupRef}
      position={[restPosition.x, restPosition.y, restPosition.z]}
      rotation={[restRotation.x, restRotation.y, restRotation.z]}
      scale={[placement.scale.x || 1, placement.scale.y || 1, placement.scale.z || 1]}
    >
      <PhotoBookMesh book={book} selected={false} onSelect={onSelect} />
    </group>
  )
}
