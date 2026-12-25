export type NextStatus = 'approved' | 'awaiting_accounting'

// 上長が承認したあとの状態を決める
export function afterManagerApproval(total: number): NextStatus {
  return total >= 150_000 ? 'awaiting_accounting' : 'approved'
}
