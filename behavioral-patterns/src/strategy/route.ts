// Strategy：承認の経路の決め方を、外から渡す
export type Report = { total: number; categories: readonly string[] }
export type Route = readonly ('manager' | 'accounting')[]

// クラスの版
export interface RoutePolicy {
  decide(report: Report): Route
}

export class AmountPolicy implements RoutePolicy {
  decide(report: Report): Route {
    return report.total >= 100_000 ? ['manager', 'accounting'] : ['manager']
  }
}

export class LodgingPolicy implements RoutePolicy {
  decide(report: Report): Route {
    return report.categories.includes('lodging')
      ? ['manager', 'accounting']
      : ['manager']
  }
}

export const routeWithPolicy = (report: Report, policy: RoutePolicy): Route =>
  policy.decide(report)

// 関数の版
// 窓口：経路の決め方は、この型の関数
export type RouteStrategy = (report: Report) => Route

export const byAmount: RouteStrategy = (report) =>
  report.total >= 100_000 ? ['manager', 'accounting'] : ['manager']

export const byCategory: RouteStrategy = (report) =>
  report.categories.includes('lodging')
    ? ['manager', 'accounting']
    : ['manager']

// 使う側は、どの決め方が来るかを知らない
export const nextRoute = (report: Report, decide: RouteStrategy): Route =>
  decide(report)
