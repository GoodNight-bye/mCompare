import { describe, expect, it } from 'vitest'
import { buildLineMaps, type LineChangeLike } from './lineAlignment'

const change = (
  originalStartLineNumber: number,
  originalEndLineNumber: number,
  modifiedStartLineNumber: number,
  modifiedEndLineNumber: number
): LineChangeLike => ({
  originalStartLineNumber,
  originalEndLineNumber,
  modifiedStartLineNumber,
  modifiedEndLineNumber
})

describe('buildLineMaps', () => {
  it('maps identical line numbers when there are no changes', () => {
    const maps = buildLineMaps([], 4, 4)
    expect([...maps.leftToRight.entries()]).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4]
    ])
    expect([...maps.rightToLeft.entries()]).toEqual([
      [1, 1],
      [2, 2],
      [3, 3],
      [4, 4]
    ])
  })

  it('shifts later lines after an insertion', () => {
    const maps = buildLineMaps([change(0, 0, 3, 3)], 4, 5)
    expect(maps.leftToRight.get(1)).toBe(1)
    expect(maps.leftToRight.get(2)).toBe(2)
    expect(maps.leftToRight.get(3)).toBe(4)
    expect(maps.leftToRight.get(4)).toBe(5)
    expect(maps.rightToLeft.get(3)).toBeUndefined()
  })

  it('shifts later lines after a deletion', () => {
    const maps = buildLineMaps([change(2, 2, 0, 0)], 5, 4)
    expect(maps.leftToRight.get(1)).toBe(1)
    expect(maps.rightToLeft.get(2)).toBe(3)
    expect(maps.rightToLeft.get(4)).toBe(5)
    expect(maps.leftToRight.get(2)).toBeUndefined()
  })

  it('pairs changed blocks by offset and leaves extra lines unmapped', () => {
    const maps = buildLineMaps([change(2, 4, 2, 3)], 5, 5)
    expect(maps.leftToRight.get(2)).toBe(2)
    expect(maps.leftToRight.get(3)).toBe(3)
    expect(maps.leftToRight.get(4)).toBeUndefined()
    expect(maps.leftToRight.get(5)).toBe(4)
  })
})
