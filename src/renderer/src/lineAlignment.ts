export interface LineChangeLike {
  originalStartLineNumber: number
  originalEndLineNumber: number
  modifiedStartLineNumber: number
  modifiedEndLineNumber: number
}

export interface LineMaps {
  leftToRight: Map<number, number>
  rightToLeft: Map<number, number>
}

/**
 * Map aligned lines across a Monaco diff. Changed blocks are paired by offset;
 * extra lines in an unequal block have no counterpart. Insertions/deletions
 * only advance the side that actually has lines.
 */
export function buildLineMaps(
  changes: LineChangeLike[],
  leftLineCount: number,
  rightLineCount: number
): LineMaps {
  const leftToRight = new Map<number, number>()
  const rightToLeft = new Map<number, number>()
  let left = 1
  let right = 1

  const mapUnchangedUntil = (leftLimit: number, rightLimit: number): void => {
    while (left < leftLimit && right < rightLimit) {
      leftToRight.set(left, right)
      rightToLeft.set(right, left)
      left++
      right++
    }
  }

  for (const change of changes) {
    const hasLeft = change.originalStartLineNumber > 0
    const hasRight = change.modifiedStartLineNumber > 0
    const leftStart = hasLeft ? change.originalStartLineNumber : leftLineCount + 1
    const rightStart = hasRight ? change.modifiedStartLineNumber : rightLineCount + 1
    mapUnchangedUntil(leftStart, rightStart)

    const leftEnd = hasLeft ? change.originalEndLineNumber : leftLineCount
    const rightEnd = hasRight ? change.modifiedEndLineNumber : rightLineCount
    const leftLength = hasLeft ? Math.max(0, leftEnd - leftStart + 1) : 0
    const rightLength = hasRight ? Math.max(0, rightEnd - rightStart + 1) : 0
    const paired = Math.min(leftLength, rightLength)
    for (let offset = 0; offset < paired; offset++) {
      leftToRight.set(leftStart + offset, rightStart + offset)
      rightToLeft.set(rightStart + offset, leftStart + offset)
    }

    if (hasLeft) left = leftEnd + 1
    if (hasRight) right = rightEnd + 1
  }

  mapUnchangedUntil(leftLineCount + 1, rightLineCount + 1)
  return { leftToRight, rightToLeft }
}
