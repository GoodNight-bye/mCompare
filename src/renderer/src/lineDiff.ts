export interface OffsetRange {
  start: number
  end: number
}

export interface LineDiffRanges {
  left: OffsetRange[]
  right: OffsetRange[]
}

interface Token {
  text: string
  start: number
  end: number
}

const TOKEN_RE = /[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|\s+|./gu
const MAX_TOKENS = 400
const MAX_LCS_CELLS = 60000

function tokenize(line: string): Token[] {
  const tokens: Token[] = []
  TOKEN_RE.lastIndex = 0
  for (let match = TOKEN_RE.exec(line); match; match = TOKEN_RE.exec(line)) {
    tokens.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length
    })
  }
  return tokens
}

function mergeRanges(ranges: OffsetRange[]): OffsetRange[] {
  const merged: OffsetRange[] = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && last.end === range.start) last.end = range.end
    else merged.push({ ...range })
  }
  return merged
}

function prefixSuffixRanges(left: string, right: string): LineDiffRanges {
  let prefix = 0
  while (prefix < left.length && prefix < right.length && left[prefix] === right[prefix]) {
    prefix++
  }
  let suffix = 0
  while (
    suffix < left.length - prefix &&
    suffix < right.length - prefix &&
    left[left.length - 1 - suffix] === right[right.length - 1 - suffix]
  ) {
    suffix++
  }
  const leftEnd = left.length - suffix
  const rightEnd = right.length - suffix
  return {
    left: leftEnd > prefix ? [{ start: prefix, end: leftEnd }] : [],
    right: rightEnd > prefix ? [{ start: prefix, end: rightEnd }] : []
  }
}

/**
 * Character ranges that differ between two aligned lines. Identifiers and
 * numbers are compared as words so `toUpperCase` vs `toLowerCase` highlights
 * the whole token, while very long lines fall back to a prefix/suffix range.
 */
export function diffLineRanges(left: string, right: string): LineDiffRanges {
  if (left === right) return { left: [], right: [] }
  const leftTokens = tokenize(left)
  const rightTokens = tokenize(right)
  if (
    leftTokens.length > MAX_TOKENS ||
    rightTokens.length > MAX_TOKENS ||
    leftTokens.length * rightTokens.length > MAX_LCS_CELLS
  ) {
    return prefixSuffixRanges(left, right)
  }

  const n = leftTokens.length
  const m = rightTokens.length
  const width = m + 1
  const dp = new Uint16Array((n + 1) * width)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * width + j] =
        leftTokens[i].text === rightTokens[j].text
          ? dp[(i + 1) * width + j + 1] + 1
          : Math.max(dp[(i + 1) * width + j], dp[i * width + j + 1])
    }
  }

  const leftRanges: OffsetRange[] = []
  const rightRanges: OffsetRange[] = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (leftTokens[i].text === rightTokens[j].text) {
      i++
      j++
    } else if (dp[(i + 1) * width + j] >= dp[i * width + j + 1]) {
      leftRanges.push({ start: leftTokens[i].start, end: leftTokens[i].end })
      i++
    } else {
      rightRanges.push({ start: rightTokens[j].start, end: rightTokens[j].end })
      j++
    }
  }
  while (i < n) {
    leftRanges.push({ start: leftTokens[i].start, end: leftTokens[i].end })
    i++
  }
  while (j < m) {
    rightRanges.push({ start: rightTokens[j].start, end: rightTokens[j].end })
    j++
  }

  if (leftRanges.length === 0 && rightRanges.length === 0) {
    return prefixSuffixRanges(left, right)
  }
  return { left: mergeRanges(leftRanges), right: mergeRanges(rightRanges) }
}
