import type { ApprovalError } from './decide-approval.js'

// 失敗の種類を足して、ここを直し忘れると型検査が通らない
export const approvalMessages: Record<ApprovalError | 'not_found', string> = {
  not_found: '申請がありません',
  not_manager: '承認できるのは上長だけです',
  not_submitted: '承認できるのは提出済みだけです',
  own_report: '自分の申請は承認できません',
}
