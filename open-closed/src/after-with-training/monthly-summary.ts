import { categoryPolicies, type Category } from './category-policy.js'

export type Item = Readonly<{ category: Category; amount: number }>

export function summarize(items: readonly Item[]): Record<string, number> {
  const totals: Record<string, number> = {}
  for (const { category, amount } of items) {
    const group = categoryPolicies[category].summaryGroup
    totals[group] = (totals[group] ?? 0) + amount
  }
  return totals
}
