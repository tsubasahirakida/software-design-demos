import type { Category } from './category.js'

export type Item = Readonly<{ category: Category; amount: number }>

// 経理の月次集計で使う区分
function groupOf(category: Category): string {
  switch (category) {
    case 'transport':
    case 'lodging':
      return '旅費'
    case 'meeting':
      return '会議費'
    case 'training':
      return '教育研修費'
    default:
      return '雑費'
  }
}

export function summarize(items: readonly Item[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const { category, amount } of items) {
    const group = groupOf(category)
    totals[group] = (totals[group] ?? 0) + amount
  }
  return totals
}
