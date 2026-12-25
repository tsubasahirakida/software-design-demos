// 悪い例: 明細を申請と別の集約にし、別々に保存する
type Report = { status: 'draft' | 'submitted'; version: number }

export function submitWhileAddingItem() {
  let report: Report = { status: 'draft', version: 1 }
  const items = [1200]

  // 1. 明細を足す操作が申請を読み、下書きだと確かめる
  const seenByAdd = { ...report }
  if (seenByAdd.status !== 'draft') throw new Error('下書きではない')

  // 2. その間に、提出の操作が申請を保存する
  report = { status: 'submitted', version: report.version + 1 }

  // 3. 明細は別の集約なので、版の確認なしに保存できる
  items.push(50_000)

  return { status: report.status, items }
}
