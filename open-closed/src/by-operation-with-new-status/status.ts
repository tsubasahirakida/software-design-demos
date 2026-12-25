// 「経理の承認待ち」を足しただけ。switch の側はまだ直していない
export type Status =
  | 'draft'
  | 'submitted'
  | 'awaiting_accounting'
  | 'approved'
  | 'rejected'
  | 'paid'

// ここに来るはずがない、を型で表す
export function assertNever(value: never): never {
  throw new Error(`想定外の状態です: ${String(value)}`)
}
