import { limits, type Category, type Item } from './limits.js'

// 費目ごとの合計を出し、上限を超えた費目を返す（1つの式）
export const overLimit = (items: Item[]): Category[] =>
  [
    ...items.reduce(
      (m, i) => m.set(i.category, (m.get(i.category) ?? 0) + i.amount),
      new Map<Category, number>(),
    ),
  ].flatMap(([c, t]) => (t > (limits[c] ?? Infinity) ? [c] : []))
