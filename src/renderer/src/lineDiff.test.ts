import { describe, expect, it } from 'vitest'
import { diffLineRanges } from './lineDiff'

function changed(text: string, ranges: { start: number; end: number }[]): string[] {
  return ranges.map((range) => text.slice(range.start, range.end))
}

describe('diffLineRanges', () => {
  it('highlights changed identifiers as whole tokens', () => {
    const left = 'const label = user.name.toUpperCase()'
    const right = 'const label = user.name.toLowerCase()'
    const result = diffLineRanges(left, right)
    expect(changed(left, result.left)).toEqual(['toUpperCase'])
    expect(changed(right, result.right)).toEqual(['toLowerCase'])
  })

  it('highlights changed numbers and punctuation', () => {
    const result = diffLineRanges('let a = 1;', 'let a = 2;')
    expect(changed('let a = 1;', result.left)).toEqual(['1'])
    expect(changed('let a = 2;', result.right)).toEqual(['2'])
  })

  it('reports whitespace-only changes', () => {
    const result = diffLineRanges('a b', 'a  b')
    expect(result.left.length + result.right.length).toBeGreaterThan(0)
    expect(changed('a  b', result.right).join('')).toContain(' ')
  })

  it('returns no ranges for equal lines', () => {
    expect(diffLineRanges('same', 'same')).toEqual({ left: [], right: [] })
  })

  it('handles one side being empty', () => {
    const result = diffLineRanges('', 'added')
    expect(result.left).toEqual([])
    expect(result.right).toEqual([{ start: 0, end: 5 }])
  })

  it('falls back for long token streams without losing the change', () => {
    const base = Array.from({ length: 500 }, (_, index) => `t${index}`).join(' ')
    const left = base + ' old'
    const right = base + ' new'
    const result = diffLineRanges(left, right)
    expect(changed(left, result.left).join('')).toContain('old')
    expect(changed(right, result.right).join('')).toContain('new')
  })
})
