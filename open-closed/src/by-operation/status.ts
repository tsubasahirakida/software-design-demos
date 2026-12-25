export type Status = 'draft' | 'submitted' | 'approved' | 'rejected' | 'paid'

// ここに来るはずがない、を型で表す
export function assertNever(value: never): never {
  throw new Error(`想定外の状態です: ${String(value)}`)
}
