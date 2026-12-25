// 状態を1つ足して、label を直し忘れた版
import { assertNever } from '../state.js'

export type Status =
  | { status: 'draft' }
  | { status: 'submitted' }
  | { status: 'awaiting_accounting' }
  | { status: 'approved'; by: string }
  | { status: 'rejected'; reason: string }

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
