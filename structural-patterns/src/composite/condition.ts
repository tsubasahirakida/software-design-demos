// Composite：1つの条件も、条件の組み合わせも、同じ形で扱う
export type Report = {
  total: number
  categories: readonly string[]
}

export interface Condition {
  isSatisfiedBy(report: Report): boolean
}

// 葉：これ以上分かれない条件
export const totalAtLeast = (amount: number): Condition => ({
  isSatisfiedBy: (report) => report.total >= amount,
})

export const includesCategory = (category: string): Condition => ({
  isSatisfiedBy: (report) => report.categories.includes(category),
})

// 枝：条件を持つ条件
export const all = (...conditions: Condition[]): Condition => ({
  isSatisfiedBy: (report) =>
    conditions.every((condition) => condition.isSatisfiedBy(report)),
})

export const any = (...conditions: Condition[]): Condition => ({
  isSatisfiedBy: (report) =>
    conditions.some((condition) => condition.isSatisfiedBy(report)),
})

// 10万円以上、または、宿泊費を含んで3万円以上なら、経理の承認も必要
export const needsAccounting: Condition = any(
  totalAtLeast(100_000),
  all(includesCategory('lodging'), totalAtLeast(30_000)),
)
