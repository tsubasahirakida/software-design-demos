import { err, ok, type Result } from '../result.js'
import { categoryPolicies, type Category } from './category-policy.js'

// 費目の名前は出てこない。定義の一覧を引くだけ
export function checkLimit(
  category: Category,
  amount: number,
): Result<number, 'over_limit'> {
  const { limit } = categoryPolicies[category]
  return limit !== undefined && amount > limit ? err('over_limit') : ok(amount)
}
