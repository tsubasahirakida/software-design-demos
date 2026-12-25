// 3通りの書き方で共通の型
export type Actor = {
  userId: string
  role: 'applicant' | 'manager' | 'accounting'
}

export type Action =
  | { type: 'submit' }
  | { type: 'approve' }
  | { type: 'reject'; reason: string }
  | { type: 'reopen' }

export type ActionError =
  | 'not_applicant'
  | 'not_manager'
  | 'not_accounting'
  | 'not_draft'
  | 'not_submitted'
  | 'not_rejected'
  | 'own_report'

export function assertNever(value: never): never {
  throw new Error(`想定していない値: ${JSON.stringify(value)}`)
}
