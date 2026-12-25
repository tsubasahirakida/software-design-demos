import { limits, type Category, type Item } from './limits.js'

function totalsByCategory(items: Item[]): Map<Category, number> {
  const totals = new Map<Category, number>()
  for (const item of items) {
    const current = totals.get(item.category) ?? 0
    totals.set(item.category, current + item.amount)
  }
  return totals
}

export function overLimit(items: Item[]): Category[] {
  const over: Category[] = []
  for (const [category, total] of totalsByCategory(items)) {
    const limit = limits[category]
    if (limit !== undefined && total > limit) over.push(category)
  }
  return over
}
