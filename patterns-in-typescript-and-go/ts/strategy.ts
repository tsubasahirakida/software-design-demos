// Strategy：承認の経路の決め方を、関数で渡す
export type Report = { total: number; categories: readonly string[] }
export type RouteStrategy = (report: Report) => string[]

export const byAmount: RouteStrategy = (report) =>
  report.total >= 100_000 ? ['manager', 'accounting'] : ['manager']

export const byCategory: RouteStrategy = (report) =>
  report.categories.includes('lodging')
    ? ['manager', 'accounting']
    : ['manager']
