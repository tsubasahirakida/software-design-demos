// State：状態を共用体型にする
export type Status =
  | { status: 'draft' }
  | { status: 'submitted' }
  | { status: 'approved'; by: string }
  | { status: 'rejected'; reason: string }

export function assertNever(value: never): never {
  throw new Error(`想定していない値: ${JSON.stringify(value)}`)
}

export function label(state: Status): string {
  switch (state.status) {
    case 'draft':
      return '下書き'
    case 'submitted':
      return '提出済み'
    case 'approved':
      return `承認済み（${state.by}）`
    case 'rejected':
      return `差し戻し: ${state.reason}`
    default:
      return assertNever(state)
  }
}
