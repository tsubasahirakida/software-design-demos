import { assertNever, type Status } from './status.js'

export function statusLabel(status: Status): string {
  switch (status) {
    case 'draft':
      return '下書き'
    case 'submitted':
      return '提出済み'
    case 'approved':
      return '承認済み'
    case 'rejected':
      return '差し戻し'
    case 'paid':
      return '支払い済み'
    default:
      return assertNever(status)
  }
}
