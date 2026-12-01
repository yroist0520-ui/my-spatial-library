import type { Placement, Shelf } from './types'

export interface PlacementInfo {
  shelfId: string
  levelId: string
  placementId: string
  shelfName: string
  levelName: string
}

/**
 * 查询一本书当前在 3D 书架上的摆放位置。
 * 2D 与 3D 共用同一份 Placement 数据，保证两侧显示一致。
 */
export function findBookPlacement(
  bookId: string,
  placements: Placement[],
  shelves: Shelf[],
): PlacementInfo | null {
  const placement = placements.find((item) => item.bookId === bookId && item.shelfId && item.levelId)
  if (!placement || !placement.shelfId || !placement.levelId) {
    return null
  }
  const shelf = shelves.find((item) => item.id === placement.shelfId)
  const level = shelf?.levels.find((item) => item.id === placement.levelId)
  if (!shelf || !level) {
    return null
  }
  return {
    shelfId: shelf.id,
    levelId: level.id,
    placementId: placement.id,
    shelfName: shelf.name,
    levelName: level.name,
  }
}
