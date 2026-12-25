import { err, ok, type Result } from '../result.js'
import type { Category } from './category.js'

// 明細1件の上限を確かめる
export function checkLimit(
  category: Category,
  amount: number,
): Result<number, 'over_limit'> {
  switch (category) {
    case 'lodging':
      return amount > 15_000 ? err('over_limit') : ok(amount)
    case 'meeting':
      return amount > 5_000 ? err('over_limit') : ok(amount)
    case 'training':
      return amount > 50_000 ? err('over_limit') : ok(amount)
    default:
      return ok(amount)
  }
}
