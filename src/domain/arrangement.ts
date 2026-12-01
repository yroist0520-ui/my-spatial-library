import { bookThickness } from './photoMigration'
import type { Book, Placement, ShelfLevel } from './types'

/** 书架内部宽度（书架两侧板之间） */
export const SHELF_WIDTH = 1.8
/** 书架深度 */
export const SHELF_DEPTH = 0.42
/** 层板厚度 */
export const BOARD_THICKNESS = 0.06
/** 书籍统一高度 */
export const BOOK_HEIGHT = 0.3
/** 书籍封面宽度（进深方向） */
export const COVER_WIDTH = 0.24

const MARGIN = 0.12
const MIN_THICKNESS = 0.05
const MAX_THICKNESS = 0.5

/** 稳定字符串哈希，返回 0..1；同一输入永远得到同一输出 */
export function hashString(input: string): number {
  let hash = 2166136261
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) / 4294967295
}

/** 基于 ID 的确定性抖动，范围 [-range, range] */
export function jitterFor(id: string, range: number): number {
  return (hashString(id) * 2 - 1) * range
}

/** 书籍在隔层上的静止高度（层板顶面 + 半书高） */
export function restingY(level: ShelfLevel): number {
  return level.height + BOARD_THICKNESS / 2 + BOOK_HEIGHT / 2
}

export interface PlacementLayout {
  id: string
  order: number
  position: { x: number; y: number; z: number }
}

/**
 * 为一个隔层生成自然排列：
 * - 按当前 order（或 x 坐标）排序后依厚度累计排布。
 * - 书与书之间的间距带轻微随机变化，避免完全等距。
 * - y 落在层板上，z 保持用户手动值（前后错落由渲染层抖动补充）。
 */
export function arrangeLevelLayout(
  placements: Placement[],
  books: Book[],
  level: ShelfLevel,
): PlacementLayout[] {
  const sorted = [...placements].sort((a, b) => {
    const orderDiff = (a.order ?? 0) - (b.order ?? 0)
    if (orderDiff !== 0) {
      return orderDiff
    }
    const xDiff = a.position.x - b.position.x
    if (Math.abs(xDiff) > 0.001) {
      return xDiff
    }
    return a.createdAt.localeCompare(b.createdAt)
  })

  const gap = Math.max(0, level.gap ?? 0.01)
  let cursor = -SHELF_WIDTH / 2 + MARGIN

  return sorted.map((placement, index) => {
    const book = books.find((item) => item.id === placement.bookId)
    const scale = placement.scale.x || 1
    const baseThickness = book ? bookThickness(book) : 0.16
    const thickness = Math.min(
      MAX_THICKNESS,
      Math.max(MIN_THICKNESS, baseThickness * scale),
    )
    const x = cursor + thickness / 2
    // 间距在设定值基础上轻微浮动（只增不减），保证不重叠且不完全等距
    cursor += thickness + gap + (jitterFor(`${placement.id}:gap`, 1) + 1) * 0.004

    return {
      id: placement.id,
      order: index,
      position: {
        x,
        y: restingY(level),
        z: placement.position.z,
      },
    }
  })
}
