// 悪い例: ID も金額も、ただの string と number
type Item = { amount: number; memo: string }

export function approve(reportId: string, approverId: string): string {
  return `${approverId} さんが申請 ${reportId} を承認しました`
}

// 引数が逆でも、型検査を通る
export const swapped = approve('sato', '1')

// 負の数も小数も、明細の形をしていれば作れる
export const broken: Item[] = [
  { amount: -500, memo: '' },
  { amount: 0.5, memo: '' },
]
