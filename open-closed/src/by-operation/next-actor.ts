import { assertNever, type Status } from './status.js'

// 次に操作するのは誰か。あとから足した操作
export function nextActor(status: Status): string {
  switch (status) {
    case 'draft':
    case 'rejected':
      return '申請者'
    case 'submitted':
      return '上長'
    case 'approved':
      return '経理'
    case 'paid':
      return 'なし'
    default:
      return assertNever(status)
  }
}
