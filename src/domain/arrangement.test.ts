import { describe, expect, it } from 'vitest'
import {
  BOOK_HEIGHT,
  BOARD_THICKNESS,
  arrangeLevelLayout,
  hashString,
  jitterFor,
  restingY,
} from './arrangement'
import { createBook, createPlacement, createShelfLevel } from './factories'
import type { Placement } from './types'

function makePlacement(bookId: string, index: number, x: number): Placement {
  return createPlacement({
    bookId,
    roomId: 'room-1',
    shelfId: 'shelf-1',
    levelId: 'level-1',
    order: index,
    position: { x, y: 0, z: 0 },
  })
}

describe('arrangement', () => {
  it('hashes strings deterministically into 0..1', () => {
    expect(hashString('abc')).toBe(hashString('abc'))
    expect(hashString('abc')).not.toBe(hashString('abd'))
    expect(hashString('任意中文')).toBe(hashString('任意中文'))
    expect(hashString('x')).toBeGreaterThanOrEqual(0)
    expect(hashString('x')).toBeLessThanOrEqual(1)
  })

  it('keeps jitter deterministic and within range', () => {
    const value = jitterFor('placement-1', 2)
    expect(value).toBe(jitterFor('placement-1', 2))
    expect(Math.abs(value)).toBeLessThanOrEqual(2)
    expect(jitterFor('placement-1', 2)).not.toBe(jitterFor('placement-2', 2))
  })

  it('computes resting height from level board and book height', () => {
    const level = createShelfLevel({ height: 0.8 })
    expect(restingY(level)).toBeCloseTo(0.8 + BOARD_THICKNESS / 2 + BOOK_HEIGHT / 2, 6)
  })

  it('arranges books side by side without overlap', () => {
    const level = createShelfLevel({ height: 0.5, gap: 0.01 })
    const books = [
      createBook({ title: 'A', thickness: 0.2 }),
      createBook({ title: 'B', thickness: 0.1 }),
      createBook({ title: 'C', thickness: 0.16 }),
    ]
    const placements = books.map((book, index) => makePlacement(book.id, index, index * 0.2))

    const layout = arrangeLevelLayout(placements, books, level)

    expect(layout).toHaveLength(3)
    expect(layout.map((item) => item.order)).toEqual([0, 1, 2])

    for (let index = 1; index < layout.length; index += 1) {
      const previous = layout[index - 1]
      const current = layout[index]
      expect(current.position.x).toBeGreaterThan(previous.position.x)
    }

    // 每本书的中心间距大于两本书厚度的一半之和（无重叠）
    const thicknesses = [0.2, 0.1, 0.16]
    for (let index = 1; index < layout.length; index += 1) {
      const distance =
        layout[index].position.x - layout[index - 1].position.x
      const minDistance =
        (thicknesses[index - 1] + thicknesses[index]) / 2
      expect(distance).toBeGreaterThan(minDistance)
    }

    // y 坐标统一落在层板上
    for (const item of layout) {
      expect(item.position.y).toBeCloseTo(restingY(level), 6)
    }
  })

  it('produces the same layout for the same input', () => {
    const level = createShelfLevel({ height: 0.5 })
    const books = [createBook({ title: 'A' }), createBook({ title: 'B' })]
    const placements = books.map((book, index) => makePlacement(book.id, index, index * 0.2))

    const first = arrangeLevelLayout(placements, books, level)
    const second = arrangeLevelLayout(placements, books, level)
    expect(first).toEqual(second)
  })

  it('respects the level gap setting', () => {
    const narrow = createShelfLevel({ height: 0.5, gap: 0 })
    const wide = createShelfLevel({ height: 0.5, gap: 0.05 })
    const books = [createBook({ title: 'A', thickness: 0.16 }), createBook({ title: 'B', thickness: 0.16 })]
    const placements = books.map((book, index) => makePlacement(book.id, index, index * 0.2))

    const narrowLayout = arrangeLevelLayout(placements, books, narrow)
    const wideLayout = arrangeLevelLayout(placements, books, wide)

    const narrowDistance = narrowLayout[1].position.x - narrowLayout[0].position.x
    const wideDistance = wideLayout[1].position.x - wideLayout[0].position.x
    expect(wideDistance).toBeGreaterThan(narrowDistance)
  })
})
