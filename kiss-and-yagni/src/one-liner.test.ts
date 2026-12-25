import { describe, expect, it } from 'vitest'
import { overLimit as clever } from './one-liner/clever.js'
import type { Item } from './one-liner/limits.js'
import { overLimit as plain } from './one-liner/plain.js'

const items: Item[] = [
  { category: 'lodging', amount: 9_000 },
  { category: 'lodging', amount: 9_000 },
  { category: 'meeting', amount: 5_000 },
  { category: 'other', amount: 100_000 },
]

describe.each([
  ['clever', clever],
  ['plain', plain],
])('%s', (_name, overLimit) => {
  it('合計が上限を超えた費目だけを返す', () => {
    // 宿泊費は合計18,000円で超過、会議費は上限ちょうど、その他は上限なし
    expect(overLimit(items)).toEqual(['lodging'])
  })

  it('明細がなければ空', () => {
    expect(overLimit([])).toEqual([])
  })
})
