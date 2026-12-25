import { assertNever, type Status } from './status.js'

// 明細を変えられるのは下書きだけ
export function canEditItems(status: Status): boolean {
  switch (status) {
    case 'draft':
      return true
    case 'submitted':
    case 'approved':
    case 'rejected':
    case 'paid':
      return false
    default:
      return assertNever(status)
  }
}
