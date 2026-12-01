import { Circle, Group, Image as KonvaImage, Layer, Rect, Stage, Text, Transformer } from 'react-konva'
import Konva from 'konva'
import { useEffect, useRef, useState } from 'react'
import type { Room, SceneObject } from '../../domain/types'
import { useKonvaImage } from '../../hooks/useKonvaImage'

interface StudioCanvasProps {
  room: Room
  objects: SceneObject[]
  backgroundAssetId: string | null
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, patch: Partial<SceneObject>) => void
  onBeforeChange: () => void
}

export function StudioCanvas({
  room,
  objects,
  backgroundAssetId,
  selectedId,
  onSelect,
  onChange,
  onBeforeChange,
}: StudioCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef<Record<string, Konva.Node>>({})
  const transformerRef = useRef<Konva.Transformer>(null)
  const [selectedNode, setSelectedNode] = useState<Konva.Node | null>(null)
  const [size, setSize] = useState({ width: 900, height: 620 })
  const backgroundImage = useKonvaImage(backgroundAssetId)

  useEffect(() => {
    const element = containerRef.current
    if (!element) {
      return
    }
    const update = () => {
      setSize({ width: element.clientWidth, height: element.clientHeight })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setSelectedNode(selectedId ? nodeRefs.current[selectedId] ?? null : null)
  }, [objects, selectedId])

  useEffect(() => {
    if (transformerRef.current) {
      transformerRef.current.nodes(selectedNode ? [selectedNode] : [])
      transformerRef.current.getLayer()?.batchDraw()
    }
  }, [selectedNode])

  function handleStageClick(event: Konva.KonvaEventObject<MouseEvent | TouchEvent>): void {
    if (event.target === event.target.getStage()) {
      onSelect(null)
    }
  }

  function handleDragEnd(object: SceneObject, node: Konva.Node): void {
    onChange(object.id, {
      position: { ...object.position, x: node.x(), z: node.y() },
    })
  }

  function handleTransformEnd(object: SceneObject, node: Konva.Node): void {
    const width = Math.max(24, node.width() * node.scaleX())
    const height = Math.max(24, node.height() * node.scaleY())
    node.scaleX(1)
    node.scaleY(1)
    onChange(object.id, {
      position: { ...object.position, x: node.x(), z: node.y() },
      rotation: { ...object.rotation, z: (node.rotation() * Math.PI) / 180 },
      size: { width, height },
    })
  }

  return (
    <div ref={containerRef} className="h-full w-full overflow-hidden rounded-2xl border border-line bg-surface-raised">
      <Stage width={size.width} height={size.height} onMouseDown={handleStageClick} onTouchStart={handleStageClick}>
        <Layer>
          <Rect width={size.width} height={size.height} fill={room.floorColor} />
          {backgroundImage ? (
            <KonvaImage
              image={backgroundImage}
              width={size.width}
              height={size.height}
              listening={false}
            />
          ) : null}
        </Layer>

        <Layer>
          {[...objects]
            .filter((object) => object.visible)
            .sort((a, b) => a.layer - b.layer)
            .map((object) => (
              <ObjectNode
                key={object.id}
                object={object}
                selected={object.id === selectedId}
                registerNode={(node) => {
                  if (node) {
                    nodeRefs.current[object.id] = node
                  } else {
                    delete nodeRefs.current[object.id]
                  }
                }}
                onSelect={() => onSelect(object.id)}
                onBeforeChange={onBeforeChange}
                onDragEnd={(node) => handleDragEnd(object, node)}
                onTransformEnd={(node) => handleTransformEnd(object, node)}
              />
            ))}
          <Transformer
            ref={transformerRef}
            rotateEnabled
            flipEnabled={false}
            borderStroke="#596a58"
            anchorStroke="#596a58"
            anchorFill="#ffffff"
            anchorSize={8}
          />
        </Layer>
      </Stage>
    </div>
  )
}

interface ObjectNodeProps {
  object: SceneObject
  selected: boolean
  registerNode: (node: Konva.Node | null) => void
  onSelect: () => void
  onBeforeChange: () => void
  onDragEnd: (node: Konva.Node) => void
  onTransformEnd: (node: Konva.Node) => void
}

function ObjectNode({
  object,
  selected,
  registerNode,
  onSelect,
  onBeforeChange,
  onDragEnd,
  onTransformEnd,
}: ObjectNodeProps) {
  const image = useKonvaImage(object.assetId)
  const width = object.size?.width ?? 140
  const height = object.size?.height ?? 140

  return (
    <Group
      ref={registerNode}
      x={object.position.x}
      y={object.position.z}
      rotation={(object.rotation.z * 180) / Math.PI}
      scaleX={object.flipX ? -1 : 1}
      scaleY={object.flipY ? -1 : 1}
      draggable={!object.locked}
      onClick={onSelect}
      onTap={onSelect}
      onDragStart={onBeforeChange}
      onDragEnd={(event) => onDragEnd(event.target)}
      onTransformStart={onBeforeChange}
      onTransformEnd={(event) => onTransformEnd(event.target)}
    >
      {image ? (
        <KonvaImage image={image} width={width} height={height} />
      ) : object.kind === 'plant' ? (
        <Circle radius={width / 2} fill={object.color} opacity={0.85} />
      ) : object.kind === 'light' ? (
        <>
          <Circle radius={width / 2} fill={object.color} opacity={0.28} />
          <Circle radius={8} fill={object.color} />
        </>
      ) : (
        <Rect width={width} height={height} fill={object.color} cornerRadius={8} opacity={0.88} />
      )}
      {selected ? (
        <Text
          text={object.name}
          y={height + 8}
          width={Math.max(width, 100)}
          align="center"
          fontSize={12}
          fill="#444441"
        />
      ) : null}
    </Group>
  )
}
