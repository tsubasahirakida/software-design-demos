import type { Context } from 'hono'

// ドメイン層の失敗を、HTTP のステータスと文言に変える
const ERRORS = {
  not_found: { status: 404, message: '申請がありません' },
  not_applicant: { status: 403, message: '自分の申請ではありません' },
  items_only_draft: {
    status: 409,
    message: '明細を変えられるのは下書きだけです',
  },
  invalid_item: { status: 400, message: '明細の形が正しくありません' },
  submit_only_draft: { status: 409, message: '提出できるのは下書きだけです' },
  no_items: { status: 409, message: '明細がない申請は提出できません' },
  approve_not_manager: { status: 403, message: '承認できるのは上長だけです' },
  approve_not_submitted: {
    status: 409,
    message: '承認できるのは提出済みだけです',
  },
  approve_own_report: { status: 403, message: '自分の申請は承認できません' },
  reject_not_manager: {
    status: 403,
    message: '差し戻しできるのは上長だけです',
  },
  reject_not_submitted: {
    status: 409,
    message: '差し戻しできるのは提出済みだけです',
  },
  reject_own_report: { status: 403, message: '自分の申請は差し戻しできません' },
  reason_required: { status: 400, message: '差し戻しの理由が必要です' },
  reopen_only_rejected: {
    status: 409,
    message: '下書きに戻せるのは差し戻しだけです',
  },
  pay_not_accounting: { status: 403, message: '支払えるのは経理だけです' },
  pay_only_approved: { status: 409, message: '支払えるのは承認済みだけです' },
} as const

export function actorOf(c: Context) {
  const userId = c.req.header('x-user-id')
  if (!userId) return undefined
  const role = c.req.header('x-role')
  return {
    userId,
    role: role === 'manager' || role === 'accounting' ? role : 'applicant',
  } as const
}

export const unauthorized = (c: Context) =>
  c.json({ error: 'x-user-id がありません' }, 401)

export const failure = (c: Context, error: keyof typeof ERRORS) =>
  c.json({ error: ERRORS[error].message }, ERRORS[error].status)
