import type { EmployeeId } from './ids.js'

// 申請1件の承認の経路。誰が決めるかは集約の外（ドメインサービス）
export type ApprovalRoute = {
  // 申請者の上長。組織に登録がなければ undefined
  readonly supervisorId: EmployeeId | undefined
  readonly needsAccounting: boolean
}
